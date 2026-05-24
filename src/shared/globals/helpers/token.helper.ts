import { config } from '@config/config';
import { prisma } from '@config/db';
import { BadRequestError, NotAuthorizedError } from '@global/helpers/error-handler';
import type { User } from '@root/generated/prisma';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const ACCESS_OPTIONS: jwt.SignOptions = {
  expiresIn: '15m',
  issuer: 'selamlove',
  audience: 'selamlove-app',
};

export interface IPreTwoFactorPayload extends jwt.JwtPayload {
  sub: string;
  scope: 'pre-2fa';
  twoFAVerified: false;
}

class TokenHelper {
  public signAccessToken(user: User & { subscription?: { status?: string } | null }): string {
    return jwt.sign(
      {
        sub: user.id,
        email: user.email,
        isPremium: user.subscription?.status === 'ACTIVE',
        twoFAVerified: true,
      },
      config.JWT_ACCESS_SECRET,
      ACCESS_OPTIONS,
    );
  }

  public signPreTwoFactorToken(userId: string): string {
    return jwt.sign(
      { sub: userId, twoFAVerified: false, scope: 'pre-2fa' },
      config.JWT_ACCESS_SECRET,
      { expiresIn: '10m' },
    );
  }

  public verifyPreTwoFactorToken(token: string): IPreTwoFactorPayload {
    try {
      const payload = jwt.verify(token, config.JWT_ACCESS_SECRET) as IPreTwoFactorPayload;
      if (payload.scope !== 'pre-2fa' || payload.twoFAVerified !== false || !payload.sub) {
        throw new NotAuthorizedError('INVALID_TOKEN');
      }
      return payload;
    } catch {
      throw new NotAuthorizedError('INVALID_TOKEN');
    }
  }

  public async issueRefreshToken(
    userId: string,
    deviceInfo?: string,
    ipAddress?: string,
    sessionId?: string,
  ): Promise<string> {
    const rawToken = crypto.randomBytes(64).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: { userId, tokenHash, deviceInfo, ipAddress, sessionId, expiresAt },
    });

    return rawToken;
  }

  public async issueTokenPair(
    user: User & { subscription?: { status?: string } | null },
    deviceInfo?: string,
    ipAddress?: string,
    sessionId?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = this.signAccessToken(user);
    const refreshToken = await this.issueRefreshToken(user.id, deviceInfo, ipAddress, sessionId);
    return { accessToken, refreshToken };
  }

  public async rotateRefreshToken(
    rawToken: string,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Atomic UPDATE...RETURNING prevents race conditions where two concurrent requests
    // both validate the same token and both succeed. Only one caller gets the row.
    const revokedRows = (await prisma.$queryRaw`
      UPDATE refresh_tokens
      SET "isRevoked" = true, "revokedAt" = now()
      WHERE "tokenHash" = ${tokenHash}
        AND "isRevoked" = false
        AND "expiresAt" > now()
      RETURNING "id", "userId"
    `) as Array<{ id: string; userId: string }>;

    if (!revokedRows || revokedRows.length === 0) {
      const existing = await prisma.refreshToken.findFirst({ where: { tokenHash } });

      if (!existing) {
        throw new NotAuthorizedError('INVALID_TOKEN');
      }

      // Expired but not revoked — normal token expiry, not a security incident
      if (!existing.isRevoked && existing.expiresAt <= new Date()) {
        throw new NotAuthorizedError('REFRESH_TOKEN_EXPIRED');
      }

      // Token was already revoked — possible reuse attack, invalidate all sessions
      await this.revokeAllTokens(existing.userId);
      throw new NotAuthorizedError('TOKEN_REUSE_DETECTED');
    }

    const revoked = revokedRows[0];
    const tokenRow = await prisma.refreshToken.findUnique({
      where: { id: revoked.id },
      include: { user: { include: { subscription: true } } },
    });

    if (!tokenRow?.user) {
      throw new NotAuthorizedError('INVALID_TOKEN');
    }

    // Carry the sessionId forward so the new token stays linked to the same device session.
    return this.issueTokenPair(
      tokenRow.user,
      deviceInfo,
      ipAddress,
      tokenRow.sessionId ?? undefined,
    );
  }

  public async revokeRefreshToken(rawToken: string, userId: string): Promise<void> {
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const token = await prisma.refreshToken.findFirst({
      where: { userId, tokenHash, isRevoked: false },
    });

    if (!token) {
      throw new BadRequestError('INVALID_TOKEN');
    }

    await prisma.refreshToken.update({
      where: { id: token.id },
      data: { isRevoked: true, revokedAt: new Date() },
    });

    // Deactivate the linked session so the device shows as logged out.
    if (token.sessionId) {
      await prisma.session.update({
        where: { id: token.sessionId },
        data: { isActive: false },
      });
    }
  }

  public async revokeAllTokens(userId: string): Promise<void> {
    await prisma.$transaction([
      prisma.refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true, revokedAt: new Date() },
      }),
      prisma.session.updateMany({
        where: { userId },
        data: { isActive: false },
      }),
    ]);
  }
}

export const tokenHelper = new TokenHelper();
