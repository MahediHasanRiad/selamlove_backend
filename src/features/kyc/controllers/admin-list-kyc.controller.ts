import { catchAsync } from '@global/decorators/catch-async';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class AdminListKycController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 10);
    const status = (req.query.status as string) || 'PENDING';

    const where: any = {};
    const validStatuses = ['PENDING', 'APPROVED', 'REJECTED'];
    if (validStatuses.includes(status.toUpperCase())) {
      where.status = status.toUpperCase();
    }

    const [total, records] = await Promise.all([
      prisma.kycVerification.count({ where }),
      prisma.kycVerification.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { submittedAt: 'asc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              profile: {
                select: {
                  gender: true,
                  religion: true,
                  languages: true,
                  city: true,
                  country: true,
                  height: true,
                  education: true,
                  interests: true,
                  avatarUrl: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return ResponseHandler.success(res, {
      message: 'KYC records fetched',
      data: records,
      meta: { page, limit, total, totalPages },
    });
  }
}
