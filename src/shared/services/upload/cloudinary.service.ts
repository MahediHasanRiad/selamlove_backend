import { BadRequestError } from '@global/helpers/error-handler';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';

export interface IUploadResult {
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

class UploadService {
  private async deleteTempFile(filePath: string): Promise<void> {
    try {
      await fs.promises.unlink(filePath);
    } catch {
      // file already gone — not an error
    }
  }

  public async uploadAvatar(
    userId: string,
    avatarId: string,
    file: Express.Multer.File,
  ): Promise<IUploadResult> {
    let result;
    try {
      result = await cloudinary.uploader.upload(file.path, {
        folder: 'selamlove/avatars',
        public_id: `avatar_${userId}`,
        overwrite: true,
        transformation: [
          { width: 800, height: 800, crop: 'fill', gravity: 'face' },
          { quality: 'auto:good', fetch_format: 'auto' },
        ],
      });
    } finally {
      await this.deleteTempFile(file.path);
    }

    if (!result?.secure_url) {
      throw new BadRequestError('Failed to upload avatar to Cloudinary');
    }

    if (avatarId) {
      await this.deleteAvatar(avatarId);
    }

    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
    };
  }

  public async uploadKycDocument(
    userId: string,
    side: 'front' | 'back',
    file: Express.Multer.File,
  ): Promise<IUploadResult> {
    let result;
    try {
      result = await cloudinary.uploader.upload(file.path, {
        folder: 'selamlove/kyc',
        public_id: `kyc_${userId}_${side}`,
        overwrite: true,
        transformation: [{ quality: 'auto:good', fetch_format: 'auto' }],
      });
    } finally {
      await this.deleteTempFile(file.path);
    }

    if (!result?.secure_url) {
      throw new BadRequestError(`Failed to upload KYC ${side} image`);
    }

    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
    };
  }

  public async deleteAvatar(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId);
  }

  public async deleteKycDocument(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId);
  }
}

export const uploadService = new UploadService();
