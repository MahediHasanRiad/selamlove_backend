import { config } from '@config/config';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { AuthProvider } from '@root/generated/prisma';
import type { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { googleTokenSchema } from '../schemas/social.schema';
import { findOrCreateSocialUser, issueLoginResponse } from './auth-common';

const googleClient = new OAuth2Client(config.GOOGLE_CLIENT_ID);

export class GoogleController {
  @catchAsync()
  @zodValidation(googleTokenSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.idToken,
      audience: config.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    if (!payload?.email || !payload.sub) {
      throw new BadRequestError('INVALID_SOCIAL_TOKEN');
    }

    const user = await findOrCreateSocialUser({
      email: payload.email,
      name: payload.name ?? payload.email.split('@')[0],
      provider: AuthProvider.GOOGLE,
      providerId: payload.sub,
    });
    const data = await issueLoginResponse(user, req);

    return ResponseHandler.success(res, { message: 'Google login successful', data });
  }
}
