import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { createFaqSchema } from '@feature/help/schemas/create-faq.schema';
import type { CreateFaqInput } from '@feature/help/schemas/create-faq.schema';

export class AdminCreateFaqController {
  @catchAsync()
  @zodValidation(createFaqSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const { question, answer, order, isActive } = req.body as CreateFaqInput;

    // If order not provided, append after last existing item
    let resolvedOrder = order;
    if (resolvedOrder === undefined) {
      const last = await prisma.faqItem.findFirst({ orderBy: { order: 'desc' } });
      resolvedOrder = last ? last.order + 1 : 0;
    }

    const faq = await prisma.faqItem.create({
      data: { question, answer, order: resolvedOrder, isActive: isActive ?? true },
      select: {
        id: true,
        question: true,
        answer: true,
        order: true,
        isActive: true,
        createdAt: true,
      },
    });

    return ResponseHandler.created(res, {
      message: 'FAQ created successfully',
      data: faq,
    });
  }
}
