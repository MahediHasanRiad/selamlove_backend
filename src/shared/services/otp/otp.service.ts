import { prisma } from '@config/db';
import { BadRequestError } from '@global/helpers/error-handler';
import { otpHelper } from '@global/helpers/otp.helper';
import { OtpPurpose, TwoFactorMethod } from '@root/generated/prisma';
import emailQueue from '@service/queues/email.queue';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import speakeasy from 'speakeasy';

class OtpService {
  public async sendOtp(email: string, purpose: OtpPurpose, method: TwoFactorMethod): Promise<void> {
    const user = await prisma.user.findUnique({
      where: {
        email,
      },
    });
    if (!user) {
      throw new BadRequestError('User not found');
    }

    // already verified email case
    if (purpose === OtpPurpose.EMAIL_VERIFY && user.isEmailVerified) {
      throw new BadRequestError('Email is already verified');
    }

    await prisma.otpCode.updateMany({
      where: {
        userId: user.id,
        purpose,
        isUsed: false,
      },
      data: { isUsed: true },
    });

    const code = otpHelper.generateOtp();
    const codeHash = await otpHelper.hash(code);
    const expiresAt =
      purpose === OtpPurpose.EMAIL_VERIFY
        ? new Date(Date.now() + 24 * 60 * 60 * 1000)
        : new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpCode.create({
      data: {
        userId: user.id,
        purpose,
        method,
        codeHash,
        expiresAt,
      },
    });

    if (method === TwoFactorMethod.EMAIL) {
      if (!user.email) {
        throw new BadRequestError('Email is required for email verification');
      }
      emailQueue.addEmailJob('verificationEmail', {
        receiverEmail: user.email,
        subject: this.subjectFor(purpose),
        templateName: 'verification',
        templateData: { username: user.name, verificationCode: code },
      });
    }

    if (method === TwoFactorMethod.SMS) {
      if (!user.phone) {
        throw new BadRequestError('Phone number is required for SMS verification');
      }
      // Implement SMS sending logic here (e.g., using Twilio)
    }
  }

  public async verifyOtp(
    email: string,
    purpose: OtpPurpose,
    submittedCode: string,
  ): Promise<boolean> {
    const otp = await prisma.otpCode.findFirst({
      where: {
        user: { email },
        purpose,
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new BadRequestError('EXPIRED_OTP');
    }

    if (otp.attempts >= 5) {
      await prisma.otpCode.update({ where: { id: otp.id }, data: { isUsed: true } });
      throw new BadRequestError('TOO_MANY_ATTEMPTS');
    }

    await prisma.otpCode.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });

    const isValid = await otpHelper.verify(submittedCode, otp.codeHash);
    if (!isValid) {
      throw new BadRequestError('INVALID_OTP');
    }

    await prisma.otpCode.update({ where: { id: otp.id }, data: { isUsed: true } });
    return true;
  }

  public async setupTotp(
    userId: string,
  ): Promise<{ secret: string; otpauthUrl: string; backupCodes: string[] }> {
    const secret = speakeasy.generateSecret({ name: 'SelamLove', length: 20 });
    const backupCodes = Array.from({ length: 8 }, () =>
      crypto.randomBytes(5).toString('hex').toUpperCase(),
    );
    const backupHashes = await Promise.all(backupCodes.map((code) => bcrypt.hash(code, 10)));

    await prisma.totpSecret.upsert({
      where: { userId },
      update: {
        secret: secret.base32,
        backupCodes: backupHashes,
        isVerified: false,
      },
      create: {
        userId,
        secret: secret.base32,
        backupCodes: backupHashes,
        isVerified: false,
      },
    });

    return {
      secret: secret.base32,
      otpauthUrl: secret.otpauth_url ?? '',
      backupCodes,
    };
  }

  public async verifyTotp(userId: string, token: string): Promise<boolean> {
    const totpSecret = await prisma.totpSecret.findUnique({ where: { userId } });
    if (!totpSecret) {
      throw new BadRequestError('INVALID_OTP');
    }

    const isValid = speakeasy.totp.verify({
      secret: totpSecret.secret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!isValid) {
      throw new BadRequestError('INVALID_OTP');
    }

    if (!totpSecret.isVerified) {
      await prisma.totpSecret.update({ where: { userId }, data: { isVerified: true } });
    }

    return true;
  }

  public async verifyTotpBackupCode(userId: string, submittedCode: string): Promise<boolean> {
    const totpSecret = await prisma.totpSecret.findUnique({ where: { userId } });
    if (!totpSecret) {
      throw new BadRequestError('INVALID_OTP');
    }

    for (const backupHash of totpSecret.backupCodes) {
      if (await bcrypt.compare(submittedCode, backupHash)) {
        await prisma.totpSecret.update({
          where: { userId },
          data: { backupCodes: totpSecret.backupCodes.filter((hash) => hash !== backupHash) },
        });
        return true;
      }
    }

    throw new BadRequestError('INVALID_OTP');
  }

  private subjectFor(purpose: OtpPurpose): string {
    if (purpose === OtpPurpose.PASSWORD_RESET) {
      return 'Reset your SelamLove password';
    }

    if (purpose === OtpPurpose.TWO_FACTOR) {
      return 'Your SelamLove two-factor code';
    }

    return 'Verify your SelamLove email';
  }

  private emailBody(code: string): string {
    return `<p>Your SelamLove verification code is <strong>${code}</strong>.</p>`;
  }
}

export const otpService = new OtpService();
