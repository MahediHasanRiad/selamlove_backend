import { config } from '@config/config';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export class Helpers {
  public static hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  public static comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  static generateAccessToken(payload: any) {
    return jwt.sign(payload, config.JWT_ACCESS_SECRET, {
      expiresIn: '15m',
    });
  }

  static generateRefreshToken(payload: any) {
    return jwt.sign(payload, config.JWT_REFRESH_SECRET, {
      expiresIn: '7d',
    });
  }

  static verifyRefreshToken(token: string) {
    return jwt.verify(token, config.JWT_REFRESH_SECRET);
  }
}
