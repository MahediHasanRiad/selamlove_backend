import { catchAsync } from '@global/decorators/catch-async';
import { BadRequestError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { profileService } from '@service/db/profile.service';
import { userCache } from '@service/redis/user.cache';
import { uploadService } from '@service/upload/cloudinary.service';
import type { Request, Response } from 'express';

export class UploadAvatarController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const file = req.file as Express.Multer.File;

    if (!file) {
      throw new BadRequestError(
        'No file uploaded. Please attach an image file under the "avatar" field.',
      );
    }

    const cachedUser = (await userCache.getUserFromCache(`user:${req.user.id}`)) as any;

    const uploaded = await uploadService.uploadAvatar(req.user.id, cachedUser?.avatarId, file);

    await profileService.updateAvatar(req.user.id, uploaded.secureUrl, uploaded.publicId);

    await userCache.deleteUserFromCache(`user:${req.user.id}`);

    return ResponseHandler.updated(res, {
      message: 'Avatar uploaded successfully',
      data: { avatarUrl: uploaded.secureUrl },
    });
  }
}
