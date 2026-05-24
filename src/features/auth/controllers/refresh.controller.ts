import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ResponseHandler } from '@global/helpers/response.handler';
import { tokenHelper } from '@global/helpers/token.helper';
import type { Request, Response } from 'express';
import { refreshSchema } from '../schemas/social.schema';
import { requestMeta } from './auth-common';

export class RefreshController {
  @catchAsync()
  @zodValidation(refreshSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { deviceInfo, ipAddress } = requestMeta(req);
    const data = await tokenHelper.rotateRefreshToken(req.body.refreshToken, deviceInfo, ipAddress);

    return ResponseHandler.success(res, { message: 'Token refreshed successfully', data });
  }
}
