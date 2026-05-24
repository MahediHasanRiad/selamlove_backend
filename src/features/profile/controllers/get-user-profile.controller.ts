import { catchAsync } from '@global/decorators/catch-async';
import { BadRequestError, NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { profileService } from '@service/db/profile.service';
import type { Request, Response } from 'express';

export class GetUserProfileController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const { userId } = req.params;
    if (!userId) {
      throw new BadRequestError('User ID is required');
    }

    const user = await profileService.getFullProfile(userId as string);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return ResponseHandler.success(res, {
      message: 'User profile fetched successfully',
      data: { user },
    });
  }
}
