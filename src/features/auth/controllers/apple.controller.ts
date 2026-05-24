import { config } from '@config/config';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { AuthProvider } from '@root/generated/prisma';
import appleSignin from 'apple-signin-auth';
import type { Request, Response } from 'express';
import { appleTokenSchema } from '../schemas/social.schema';
import { findOrCreateSocialUser, issueLoginResponse } from './auth-common';

export class AppleController {
  @catchAsync()
  @zodValidation(appleTokenSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const payload = await appleSignin.verifyIdToken(req.body.identityToken, {
      audience: config.APPLE_CLIENT_ID,
      ignoreExpiration: false,
    });

    if (!payload?.email || !payload.sub) {
      throw new BadRequestError('INVALID_SOCIAL_TOKEN');
    }

    const user = await findOrCreateSocialUser({
      email: payload.email,
      name: req.body.fullName ?? payload.email.split('@')[0],
      provider: AuthProvider.APPLE,
      providerId: payload.sub,
    });
    const data = await issueLoginResponse(user, req);

    return ResponseHandler.success(res, { message: 'Apple login successful', data });
  }
}
