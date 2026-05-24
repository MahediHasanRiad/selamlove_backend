import { config } from '@config/config';
import { prisma } from '@config/db';
import { ForbiddenError } from '@global/helpers/error-handler';
import type { Role } from '@root/generated/prisma';
import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import passport from 'passport';
import { ExtractJwt, Strategy as JwtStrategy } from 'passport-jwt';
import { Strategy as LocalStrategy } from 'passport-local';

passport.use(
  'local',
  new LocalStrategy(
    { usernameField: 'email', passwordField: 'password', session: false },
    async (email, password, done) => {
      try {
        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.password) {
          return done(null, false, { message: 'INVALID_CREDENTIALS' });
        }

        if (!user.isActive) {
          return done(null, false, { message: 'ACCOUNT_SUSPENDED' });
        }

        const isValid = await bcrypt.compare(password, user.password);
        return isValid ? done(null, user) : done(null, false, { message: 'INVALID_CREDENTIALS' });
      } catch (error) {
        return done(error);
      }
    },
  ),
);

passport.use(
  'jwt',
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.JWT_ACCESS_SECRET,
      issuer: 'selamlove',
      audience: 'selamlove-app',
    },
    async (payload, done) => {
      try {
        const user = await prisma.user.findUnique({
          where: { id: payload.sub },
        });

        if (!user || !user.isActive) {
          return done(null, false);
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    },
  ),
);

export const requireAuth = passport.authenticate('jwt', { session: false });

export const requireRole = (...roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user?.role || !roles.includes(req.user.role as Role)) {
      throw new ForbiddenError('FORBIDDEN');
    }

    next();
  };
};

export const requirePremium = (feature: keyof NonNullable<Express.Request['user']>) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const subscription = req.user?.subscription as Record<string, any> | undefined;

    if (subscription?.status !== 'ACTIVE') {
      throw new ForbiddenError('PREMIUM_REQUIRED');
    }

    if (subscription?.[feature as string] !== true) {
      throw new ForbiddenError('FEATURE_LOCKED');
    }

    next();
  };
};

export const passportConfig = passport;
export { passport };
