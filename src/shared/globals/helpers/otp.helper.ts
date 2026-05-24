import bcrypt from 'bcryptjs';
import crypto from 'crypto';

class OtpHelper {
  public generateOtp(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  public hash(value: string): Promise<string> {
    return bcrypt.hash(value, 10);
  }

  public verify(value: string, hash: string): Promise<boolean> {
    return bcrypt.compare(value, hash);
  }
}

export const otpHelper = new OtpHelper();
