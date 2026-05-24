import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { presenceCache } from '@socket/presence';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class GetOnlineStatusController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const userId = req.user.id;

    // Get all active match partner userIds in one lean query
    const matchUsers = await prisma.matchUser.findMany({
      where: { userId, match: { isActive: true } },
      select: {
        match: {
          select: {
            users: {
              where: { userId: { not: userId } },
              select: { userId: true },
            },
          },
        },
      },
    });

    const partnerIds = matchUsers.flatMap((mu) => mu.match.users.map((u) => u.userId));

    const onlineMap = await presenceCache.isOnlineBatch(partnerIds);

    const users = partnerIds.map((id) => ({ userId: id, isOnline: onlineMap[id] ?? false }));

    return ResponseHandler.success(res, {
      message: 'Online status fetched',
      data: { users },
    });
  }
}
