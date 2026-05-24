import { catchAsync } from '@global/decorators/catch-async';
import { BadRequestError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class AdminGetReportController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new BadRequestError('Report ID is required');

    const report = await prisma.report.findUnique({
      where: { id },
      include: {
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: {
              select: {
                avatarUrl: true,
                gender: true,
                city: true,
                country: true,
                isVerifiedBadge: true,
              },
            },
          },
        },
        reported: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            profile: {
              select: {
                avatarUrl: true,
                gender: true,
                city: true,
                country: true,
                isVerifiedBadge: true,
              },
            },
          },
        },
      },
    });

    if (!report) throw new NotFoundError('Report not found');

    return ResponseHandler.success(res, { message: 'Report fetched', data: report });
  }
}
