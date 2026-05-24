import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { AuthProvider } from '@root/generated/prisma';
import axios from 'axios';
import type { Request, Response } from 'express';
import { facebookTokenSchema } from '../schemas/social.schema';
import { findOrCreateSocialUser, issueLoginResponse } from './auth-common';

export class FacebookController {
  @catchAsync()
  @zodValidation(facebookTokenSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { data } = await axios.get('https://graph.facebook.com/me', {
      params: { fields: 'id,name,email', access_token: req.body.accessToken },
    });

    if (!data?.id || !data?.email) {
      throw new BadRequestError('INVALID_SOCIAL_TOKEN');
    }

    const user = await findOrCreateSocialUser({
      email: data.email,
      name: data.name ?? data.email.split('@')[0],
      provider: AuthProvider.FACEBOOK,
      providerId: data.id,
    });
    const loginData = await issueLoginResponse(user, req);

    return ResponseHandler.success(res, { message: 'Facebook login successful', data: loginData });
  }
}
