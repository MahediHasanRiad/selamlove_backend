import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { tokenHelper } from '@global/helpers/token.helper';
import type { Request, Response } from 'express';
import { logoutSchema } from '../schemas/social.schema';

export class LogoutController {
  @catchAsync()
  @zodValidation(logoutSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    if (req.body.logoutAll) {
      await tokenHelper.revokeAllTokens(req.user.id);
    } else if (req.body.refreshToken) {
      await tokenHelper.revokeRefreshToken(req.body.refreshToken, req.user.id);
    }

    return ResponseHandler.success(res, { message: 'Logout successful' });
  }
}
