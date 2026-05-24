import { prisma } from '@config/db';
import { sanitizeUser } from '@global/decorators/sanitize-user';
import { tokenHelper } from '@global/helpers/token.helper';
import emailQueue from '@service/queues/email.queue';
import { notificationPrefsCache } from '@service/redis/notification-prefs.cache';
import type { AuthProvider, User } from '@root/generated/prisma';
import {
  Gender,
  SubscriptionPlan,
  SubscriptionStatus,
  PaymentProvider,
} from '@root/generated/prisma';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// Maximum active sessions allowed per user. Oldest session is evicted when
// this limit is exceeded (prevents unbounded table growth).
const MAX_SESSIONS_PER_USER = 20;

// A valid deviceId is a non-empty string up to 128 characters.
const DEVICE_ID_MAX_LEN = 128;

export function requestMeta(req: { get(name: string): string | undefined; ip?: string }) {
  const rawDeviceId = req.get('x-device-id');
  const ua = req.get('user-agent');
  const deviceId =
    rawDeviceId && rawDeviceId.trim().length > 0
      ? rawDeviceId.trim().slice(0, DEVICE_ID_MAX_LEN)
      : deriveDeviceId(ua);

  return {
    deviceInfo: ua,
    ipAddress: req.ip,
    deviceId,
  };
}

// Deterministic fallback used when the client has not yet been updated to send
// X-Device-Id. Hashes the user-agent only (not IP) so the same browser on a
// different network still resolves to the same fingerprint. This is weaker than
// a real client-issued UUID — a browser update changes it — but it avoids the
// AND(ua, ip) trap that causes constant false-positive alerts.
function deriveDeviceId(ua: string | undefined): string {
  const input = `ua-fingerprint:${ua ?? 'unknown'}`;
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, 36);
}

export async function upsertSession(
  userId: string,
  deviceId: string,
  deviceInfo?: string,
  ipAddress?: string,
): Promise<{ id: string; isNew: boolean }> {
  const existing = await prisma.session.findUnique({
    where: { userId_deviceId: { userId, deviceId } },
    select: { id: true },
  });

  // Enforce session cap: evict the least-recently-seen active session to make room.
  if (!existing) {
    const activeCount = await prisma.session.count({ where: { userId, isActive: true } });
    if (activeCount >= MAX_SESSIONS_PER_USER) {
      const oldest = await prisma.session.findFirst({
        where: { userId, isActive: true },
        orderBy: { lastSeenAt: 'asc' },
        select: { id: true },
      });
      if (oldest) {
        await prisma.session.update({ where: { id: oldest.id }, data: { isActive: false } });
      }
    }
  }

  const session = await prisma.session.upsert({
    where: { userId_deviceId: { userId, deviceId } },
    update: { deviceInfo, ipAddress, isActive: true, lastSeenAt: new Date() },
    create: { userId, deviceId, deviceInfo, ipAddress },
    select: { id: true },
  });

  return { id: session.id, isNew: existing === null };
}

export async function issueLoginResponse(user: User & { subscription?: any }, req: any) {
  const { deviceInfo, ipAddress, deviceId } = requestMeta(req);

  // Upsert session before issuing tokens so the new token row can reference it.
  const { id: sessionId, isNew: isNewDevice } = await upsertSession(
    user.id,
    deviceId,
    deviceInfo,
    ipAddress,
  );

  const tokens = await tokenHelper.issueTokenPair(user, deviceInfo, ipAddress, sessionId);

  if (isNewDevice && user.email) {
    const prefs = await notificationPrefsCache.get(user.id);
    if (!prefs || prefs.emailSecurityAlerts) {
      emailQueue.addEmailJob('newDeviceLogin', {
        receiverEmail: user.email,
        subject: 'New sign-in to your account',
        templateName: 'new-device-login',
        templateData: { username: user.name ?? 'there', deviceInfo, ipAddress },
      });
    }
  }

  return { ...tokens, user: sanitizeUser(user) };
}

export async function findOrCreateSocialUser(input: {
  email: string;
  name: string;
  provider: AuthProvider;
  providerId: string;
}) {
  const socialField =
    input.provider === 'GOOGLE'
      ? 'googleId'
      : input.provider === 'APPLE'
        ? 'appleId'
        : 'facebookId';

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { [socialField]: input.providerId }],
    },
    include: { subscription: true, profile: true },
  });

  if (user) {
    return prisma.user.update({
      where: { id: user.id },
      data: { [socialField]: input.providerId, authProvider: input.provider },
      include: { subscription: true, profile: true },
    });
  }

  const randompassword = await bcrypt.hash(cryptoRandomPassword(), 12);
  user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      password: randompassword,
      authProvider: input.provider,
      [socialField]: input.providerId,
      isEmailVerified: true,
      profile: {
        create: {
          name: input.name,
          dateOfBirth: new Date('2000-01-01'),
          gender: Gender.OTHER,
          interests: [],
          prefCountries: [],
        },
      },
      subscription: {
        create: {
          plan: SubscriptionPlan.FREE,
          status: SubscriptionStatus.ACTIVE,
          provider: PaymentProvider.NONE,
        },
      },
    },
    include: { subscription: true, profile: true },
  });

  return user;
}

function cryptoRandomPassword(): string {
  return crypto.randomBytes(32).toString('hex');
}
