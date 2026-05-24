import { catchAsync } from '@global/decorators/catch-async';
import { BadRequestError, NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { prisma } from '@config/db';
import { uploadService } from '@service/upload/cloudinary.service';
import type { Request, Response } from 'express';
import type { SubmitKycInput } from '@feature/kyc/schemas/submit-kyc.schema';
import { KycDocumentType } from '@root/generated/prisma';

export class SubmitKycController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const { documentType } = req.body as SubmitKycInput;

    if (KycDocumentType[documentType as keyof typeof KycDocumentType] === undefined) {
      throw new BadRequestError(
        `Invalid documentType. Allowed types are: ${Object.values(KycDocumentType).join(', ')}`,
      );
    }

    const files = req.files as Record<string, Express.Multer.File[]>;
    const frontFile = files?.frontImage?.[0];
    const backFile = files?.backImage?.[0];

    if (!frontFile) throw new BadRequestError('Front side image is required');
    if (!backFile) throw new BadRequestError('Back side image is required');

    const existing = await prisma.kycVerification.findUnique({
      where: { userId: req.user.id },
    });

    if (existing?.status === 'PENDING') {
      throw new BadRequestError('Your KYC application is already under review');
    }
    if (existing?.status === 'APPROVED') {
      throw new BadRequestError('Your identity is already verified');
    }

    if (existing) {
      await uploadService.deleteKycDocument(existing.frontImageId);
      await uploadService.deleteKycDocument(existing.backImageId);
    }

    const [frontUploaded, backUploaded] = await Promise.all([
      uploadService.uploadKycDocument(req.user.id, 'front', frontFile),
      uploadService.uploadKycDocument(req.user.id, 'back', backFile),
    ]);

    const kyc = await prisma.kycVerification.upsert({
      where: { userId: req.user.id },
      create: {
        userId: req.user.id,
        documentType,
        frontImageUrl: frontUploaded.secureUrl,
        frontImageId: frontUploaded.publicId,
        backImageUrl: backUploaded.secureUrl,
        backImageId: backUploaded.publicId,
        status: 'PENDING',
      },
      update: {
        documentType,
        frontImageUrl: frontUploaded.secureUrl,
        frontImageId: frontUploaded.publicId,
        backImageUrl: backUploaded.secureUrl,
        backImageId: backUploaded.publicId,
        status: 'PENDING',
        rejectionReason: null,
        reviewedBy: null,
        reviewedAt: null,
        submittedAt: new Date(),
      },
    });

    await prisma.user.update({
      where: { id: req.user.id },
      data: { kycStatus: 'PENDING' },
    });

    return ResponseHandler.created(res, {
      message: 'KYC documents submitted successfully. Review may take up to 48 hours.',
      data: { id: kyc.id, status: kyc.status, submittedAt: kyc.submittedAt },
    });
  }
}
