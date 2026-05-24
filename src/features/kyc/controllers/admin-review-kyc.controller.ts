import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { BadRequestError, NotAuthorizedError, NotFoundError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { reviewKycSchema } from '@feature/kyc/schemas/review-kyc.schema';
import type { ReviewKycInput } from '@feature/kyc/schemas/review-kyc.schema';

export class AdminReviewKycController {
  @catchAsync()
  @zodValidation(reviewKycSchema)
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('Not authenticated');

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new BadRequestError('KYC record ID is required');

    const { action, rejectionReason } = req.body as ReviewKycInput;

    const kyc = await prisma.kycVerification.findUnique({ where: { id } });
    if (!kyc) throw new NotFoundError('KYC record not found');

    if (kyc.status !== 'PENDING') {
      throw new BadRequestError(`This application has already been ${kyc.status.toLowerCase()}`);
    }

    const newStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';

    const [updated] = await prisma.$transaction([
      prisma.kycVerification.update({
        where: { id: id as string },
        data: {
          status: newStatus,
          rejectionReason: action === 'reject' ? rejectionReason : null,
          reviewedBy: req.user.id,
          reviewedAt: new Date(),
        },
      }),
      prisma.user.update({
        where: { id: kyc.userId },
        data: { kycStatus: newStatus },
      }),
      ...(action === 'approve'
        ? [
            prisma.profile.updateMany({
              where: { userId: kyc.userId },
              data: { isVerifiedBadge: true },
            }),
          ]
        : []),
    ]);

    return ResponseHandler.updated(res, {
      message: `KYC application ${newStatus.toLowerCase()} successfully`,
      data: { id: updated.id, status: updated.status, reviewedAt: updated.reviewedAt },
    });
  }
}
