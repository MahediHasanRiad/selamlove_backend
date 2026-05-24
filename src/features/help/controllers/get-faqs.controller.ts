import { catchAsync } from '@global/decorators/catch-async';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class GetFaqsController {
  @catchAsync()
  public async execute(_req: Request, res: Response): Promise<Response> {
    const faqs = await prisma.faqItem.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        question: true,
        answer: true,
        order: true,
      },
    });

    return ResponseHandler.success(res, {
      message: 'FAQs fetched successfully',
      data: faqs,
    });
  }
}
