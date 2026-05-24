import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { subscriptionService } from '@service/db/subscription.service';
import type { Request, Response } from 'express';

export class GetSubscriptionController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const subscription = await subscriptionService.getByUserId(req.user.id);

    return ResponseHandler.success(res, {
      message: 'Subscription fetched successfully',
      data: { subscription: subscription ?? { plan: 'FREE', status: 'ACTIVE' } },
    });
  }
}
