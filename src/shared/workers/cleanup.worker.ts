import { config } from '@config/config';
import type { Logger } from '@config/logger';
import { prisma } from '@config/db';
import type { Job } from 'bullmq';

class CleanupWorker {
  private readonly log: Logger;

  constructor() {
    this.log = config.logger;
  }

  async runCleanup(job: Job): Promise<void> {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    this.log.info(`[CleanupWorker] Starting daily database cleanup`, { jobId: job.id });
    await job.updateProgress(0);

    // 1. OTP codes — expired or already used
    const deletedOtps = await prisma.otpCode.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: now } }, { isUsed: true }],
      },
    });
    this.log.info(`[CleanupWorker] Deleted ${deletedOtps.count} OTP codes`);
    await job.updateProgress(25);

    // 2. Refresh tokens — expired or revoked
    // Run before session cleanup so FK constraints don't block session deletes
    const deletedTokens = await prisma.refreshToken.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: now } }, { isRevoked: true }],
      },
    });
    this.log.info(`[CleanupWorker] Deleted ${deletedTokens.count} refresh tokens`);
    await job.updateProgress(50);

    // 3. Sessions — inactive and not seen for 30+ days
    // First remove any remaining linked refresh tokens, then delete sessions
    const staleSessions = await prisma.session.findMany({
      where: { isActive: false, lastSeenAt: { lt: thirtyDaysAgo } },
      select: { id: true },
    });

    if (staleSessions.length > 0) {
      const sessionIds = staleSessions.map((s) => s.id);
      await prisma.$transaction([
        prisma.refreshToken.deleteMany({ where: { sessionId: { in: sessionIds } } }),
        prisma.session.deleteMany({ where: { id: { in: sessionIds } } }),
      ]);
      this.log.info(`[CleanupWorker] Deleted ${staleSessions.length} stale sessions`);
    }
    await job.updateProgress(75);

    // 4. TOTP secrets — unverified setups abandoned for more than 24 h
    // Verified secrets are never touched here
    const deletedTotp = await prisma.totpSecret.deleteMany({
      where: { isVerified: false, createdAt: { lt: oneDayAgo } },
    });
    this.log.info(`[CleanupWorker] Deleted ${deletedTotp.count} unverified TOTP secrets`);
    await job.updateProgress(100);

    this.log.info(`[CleanupWorker] Daily cleanup completed`, { jobId: job.id });
  }
}

const cleanupWorker = new CleanupWorker();
export default cleanupWorker;
