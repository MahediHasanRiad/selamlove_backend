import { prisma } from '@config/db';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import {
  OtpPurpose,
  PaymentProvider,
  SubscriptionPlan,
  SubscriptionStatus,
  TwoFactorMethod,
} from '@root/generated/prisma';
import { otpService } from '@service/otp/otp.service';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { registerSchema } from '../schemas/register.schema';

export class RegisterController {
  @catchAsync()
  @zodValidation(registerSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { email, password, name, country, locationLng, locationLat, city } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new BadRequestError(
        'This email is already registered. Please use a different email address.',
      );
    }

    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const user = await prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new BadRequestError(
          'This email is already registered. Please use a different email address.',
        );
      }

      const createdUser = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          profile: {
            create: {
              name,
              country,
              locationLng,
              locationLat,
              city,
              interests: [],
              prefCountries: [],
            },
          },
          subscription: {
            create: {
              plan: SubscriptionPlan.FREE,
              status: SubscriptionStatus.ACTIVE,
              provider: PaymentProvider.NONE,
            },
          },
        },
        omit: { password: true },
      });

      return createdUser;
    });
    await otpService.sendOtp(user.email, OtpPurpose.EMAIL_VERIFY, TwoFactorMethod.EMAIL);

    return ResponseHandler.created(res, {
      message: 'Please verify your email to complete registration',
      data: user,
    });
  }
}
