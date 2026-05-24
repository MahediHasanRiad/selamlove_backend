import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { profileService } from '@service/db/profile.service';
import type { Request, Response } from 'express';

export class GetProfileController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const user = await profileService.getFullProfile(req.user.id);

    if (!user) {
      throw new NotFoundError('Profile not found');
    }

    return ResponseHandler.success(res, {
      message: 'Profile fetched successfully',
      data: { user },
    });
  }
}
