type AnyUser = Record<string, any>;

const SENSITIVE_FIELDS = [
  'password',
  'password',
  'emailVerifyToken',
  'emailVerifyExpiry',
  'passwordResetToken',
  'passwordResetExpiry',
  'fcmToken',
];

export function sanitizeUser<T extends AnyUser | null | undefined>(user: T): T {
  if (!user) {
    return user;
  }

  const sanitized: AnyUser = Array.isArray(user) ? [...user] : { ...user };

  for (const field of SENSITIVE_FIELDS) {
    delete sanitized[field];
  }

  return sanitized as T;
}
