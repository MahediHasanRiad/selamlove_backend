import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { updateFaqSchema } from '@feature/help/schemas/update-faq.schema';
import type { UpdateFaqInput } from '@feature/help/schemas/update-faq.schema';

export class AdminUpdateFaqController {
  @catchAsync()
  @zodValidation(updateFaqSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;
    const body = req.body as UpdateFaqInput;

    const existing = await prisma.faqItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('FAQ item not found');

    const updated = await prisma.faqItem.update({
      where: { id },
      data: body,
      select: {
        id: true,
        question: true,
        answer: true,
        order: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return ResponseHandler.updated(res, {
      message: 'FAQ updated successfully',
      data: updated,
    });
  }
}
