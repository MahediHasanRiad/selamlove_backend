import { catchAsync } from '@global/decorators/catch-async';
import { NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class AdminDeleteFaqController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    const id = req.params.id as string;

    const existing = await prisma.faqItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('FAQ item not found');

    await prisma.faqItem.delete({ where: { id } });

    return ResponseHandler.deleted(res, { message: 'FAQ deleted successfully' });
  }
}
