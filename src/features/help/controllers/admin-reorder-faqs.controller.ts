import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { reorderFaqsSchema } from '@feature/help/schemas/reorder-faqs.schema';
import type { ReorderFaqsInput } from '@feature/help/schemas/reorder-faqs.schema';

export class AdminReorderFaqsController {
  @catchAsync()
  @zodValidation(reorderFaqsSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { items } = req.body as ReorderFaqsInput;

    const ids = items.map((i) => i.id);
    const existing = await prisma.faqItem.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      throw new BadRequestError('One or more FAQ item IDs not found');
    }

    await prisma.$transaction(
      items.map(({ id, order }) => prisma.faqItem.update({ where: { id }, data: { order } })),
    );

    return ResponseHandler.updated(res, { message: 'FAQ order updated successfully' });
  }
}
