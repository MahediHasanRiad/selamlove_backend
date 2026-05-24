import { catchAsync } from '@global/decorators/catch-async';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class GetCommunityRulesController {
  @catchAsync()
  public async execute(_req: Request, res: Response): Promise<Response> {
    const rules = await prisma.communityRule.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { id: true, content: true, updatedAt: true },
    });

    return ResponseHandler.success(res, {
      message: 'Community rules fetched successfully',
      data: rules ?? null,
    });
  }
}
