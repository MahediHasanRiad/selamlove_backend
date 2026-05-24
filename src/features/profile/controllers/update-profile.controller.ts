import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { profileService } from '@service/db/profile.service';
import { userCache } from '@service/redis/user.cache';
import type { Request, Response } from 'express';
import { updateProfileSchema, type UpdateProfileInput } from '../schemas/update-profile.schema';
import { userService } from '@service/db/user.service';

export class UpdateProfileController {
  @catchAsync()
  @zodValidation(updateProfileSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) {
      throw new NotAuthorizedError('User not authenticated');
    }

    const body = req.body as UpdateProfileInput;

    // Build the prisma update payload — only include fields that were sent
    const data: Record<string, unknown> = {};
    const fields: (keyof UpdateProfileInput)[] = [
      'name',
      'dateOfBirth',
      'gender',
      'bio',
      'height',
      'heightUnit',
      'ethnicity',
      'religion',
      'languages',
      'education',
      'profession',
      'relationshipIntent',
      'city',
      'country',
      'locationLng',
      'locationLat',
      'interests',
      'prefAgeMin',
      'prefAgeMax',
      'prefGenders',
      'prefMaxDistanceKm',
      'prefCountries',
      'prefEthnicities',
      'prefOnlyVerified',
    ];

    for (const field of fields) {
      if (body[field] !== undefined) {
        if (field === 'dateOfBirth') {
          data[field] = new Date(body[field] as string);
        } else {
          data[field] = body[field];
        }
      }
    }

    const profile = await profileService.updateProfile(req.user.id, data);

    if (body.name !== undefined) {
      await userService.updateProfile(req.user.id, { name: body.name });
    }

    // Invalidate the lean cache so /me reflects updated name/avatar/etc.
    await userCache.deleteUserFromCache(`user:${req.user.id}`);

    return ResponseHandler.updated(res, {
      message: 'Profile updated successfully',
      data: { profile },
    });
  }
}
