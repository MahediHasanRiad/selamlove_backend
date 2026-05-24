import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';

export class GetKycStatusController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const kyc = await prisma.kycVerification.findUnique({
      where: { userId: req.user.id },
      select: {
        id: true,
        status: true,
        documentType: true,
        rejectionReason: true,
        submittedAt: true,
        reviewedAt: true,
        updatedAt: true,
      },
    });

    if (!kyc) {
      return ResponseHandler.success(res, {
        message: 'KYC status retrieved',
        data: { status: 'NOT_SUBMITTED' },
      });
    }

    return ResponseHandler.success(res, {
      message: 'KYC status retrieved',
      data: kyc,
    });
  }
}
