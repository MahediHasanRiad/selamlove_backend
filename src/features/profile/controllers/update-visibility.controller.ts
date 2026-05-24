import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { updateVisibilitySchema } from '@feature/profile/schemas/update-visibility.schema';
import type { UpdateVisibilityInput } from '@feature/profile/schemas/update-visibility.schema';

export class UpdateVisibilityController {
  @catchAsync()
  @zodValidation(updateVisibilitySchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const { visibilityMode } = req.body as UpdateVisibilityInput;

    const profile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: { visibilityMode },
      select: { visibilityMode: true },
    });

    return ResponseHandler.updated(res, {
      message: 'Visibility updated successfully',
      data: { visibilityMode: profile.visibilityMode },
    });
  }
}
