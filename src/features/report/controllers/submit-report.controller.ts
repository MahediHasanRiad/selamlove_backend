import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError, NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { submitReportSchema } from '@feature/report/schemas/submit-report.schema';
import type { SubmitReportInput } from '@feature/report/schemas/submit-report.schema';

export class SubmitReportController {
  @catchAsync()
  @zodValidation(submitReportSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const { reportedId, type, reason, description } = req.body as SubmitReportInput;

    if (reportedId === req.user.id) {
      throw new BadRequestError('You cannot report or block yourself');
    }

    const reportedUser = await prisma.user.findUnique({ where: { id: reportedId } });
    if (!reportedUser) throw new NotFoundError('User not found');

    // Prevent duplicate active block
    if (type === 'BLOCK') {
      const existingBlock = await prisma.report.findFirst({
        where: { reporterId: req.user.id, reportedId, type: 'BLOCK' },
      });
      if (existingBlock) throw new BadRequestError('You have already blocked this user');
    }

    // Prevent duplicate pending report for the same reason
    if (type === 'REPORT') {
      const existingReport = await prisma.report.findFirst({
        where: {
          reporterId: req.user.id,
          reportedId,
          type: 'REPORT',
          reason: reason as any,
          status: 'PENDING',
        },
      });
      if (existingReport) {
        throw new BadRequestError('You have already submitted this report and it is under review');
      }
    }

    const report = await prisma.report.create({
      data: {
        reporterId: req.user.id,
        reportedId,
        type,
        reason: reason as any,
        description,
        status: 'PENDING',
      },
      select: {
        id: true,
        type: true,
        reason: true,
        status: true,
        createdAt: true,
      },
    });

    const message =
      type === 'BLOCK' ? 'User blocked successfully' : 'Report submitted successfully';

    return ResponseHandler.created(res, { message, data: report });
  }
}
