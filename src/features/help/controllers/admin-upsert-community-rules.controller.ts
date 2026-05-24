import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { upsertCommunityRulesSchema } from '@feature/help/schemas/upsert-community-rules.schema';
import type { UpsertCommunityRulesInput } from '@feature/help/schemas/upsert-community-rules.schema';

export class AdminUpsertCommunityRulesController {
  @catchAsync()
  @zodValidation(upsertCommunityRulesSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { content } = req.body as UpsertCommunityRulesInput;

    const existing = await prisma.communityRule.findFirst({ orderBy: { createdAt: 'desc' } });

    let rules;
    if (existing) {
      rules = await prisma.communityRule.update({
        where: { id: existing.id },
        data: { content },
        select: { id: true, content: true, updatedAt: true },
      });
    } else {
      rules = await prisma.communityRule.create({
        data: { content },
        select: { id: true, content: true, updatedAt: true },
      });
    }

    return ResponseHandler.updated(res, {
      message: 'Community rules updated successfully',
      data: rules,
    });
  }
}
