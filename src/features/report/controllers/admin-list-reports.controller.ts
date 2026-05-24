import { catchAsync } from '@global/decorators/catch-async';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class AdminListReportsController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 10);
    const status = (req.query.status as string)?.toUpperCase();
    const type = (req.query.type as string)?.toUpperCase();

    const where: any = {};
    const validStatuses = ['PENDING', 'REVIEWED', 'RESOLVED', 'DISMISSED'];
    const validTypes = ['REPORT', 'BLOCK'];

    if (status && validStatuses.includes(status)) where.status = status;
    if (type && validTypes.includes(type)) where.type = type;

    const [total, reports] = await Promise.all([
      prisma.report.count({ where }),
      prisma.report.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: {
            select: {
              id: true,
              name: true,
              email: true,
              profile: { select: { avatarUrl: true } },
            },
          },
          reported: {
            select: {
              id: true,
              name: true,
              email: true,
              profile: { select: { avatarUrl: true } },
            },
          },
        },
      }),
    ]);

    return ResponseHandler.success(res, {
      message: 'Reports fetched',
      data: reports,
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }
}
