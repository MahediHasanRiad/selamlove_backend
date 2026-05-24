import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError, NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { adminReviewReportSchema } from '@feature/report/schemas/admin-review-report.schema';
import type { AdminReviewReportInput } from '@feature/report/schemas/admin-review-report.schema';

export class AdminReviewReportController {
  @catchAsync()
  @zodValidation(adminReviewReportSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('Not authenticated');

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new BadRequestError('Report ID is required');

    const { status, note } = req.body as AdminReviewReportInput;

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) throw new NotFoundError('Report not found');

    if (report.status !== 'PENDING' && report.status !== 'REVIEWED') {
      throw new BadRequestError(`Report is already ${report.status.toLowerCase()}`);
    }

    const updated = await prisma.report.update({
      where: { id },
      data: {
        status,
        description: note ?? report.description,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
      },
      select: {
        id: true,
        type: true,
        reason: true,
        status: true,
        reviewedBy: true,
        reviewedAt: true,
      },
    });

    return ResponseHandler.updated(res, {
      message: `Report marked as ${status.toLowerCase()}`,
      data: updated,
    });
  }
}
