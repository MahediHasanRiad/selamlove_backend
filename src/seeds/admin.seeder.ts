import bcrypt from 'bcryptjs';
import type { SeedTask } from './types';
import { Role } from '../generated/prisma';

const DEFAULT_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@selamlove.com';
const DEFAULT_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456';
const DEFAULT_ADMIN_NAME = process.env.SEED_ADMIN_NAME ?? 'SelamLove Admin';

export const adminSeeder: SeedTask = {
  name: 'admin-user',
  run: async ({ prisma }) => {
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 12);

    await prisma.user.upsert({
      where: { email: DEFAULT_ADMIN_EMAIL },
      update: {
        name: DEFAULT_ADMIN_NAME,
        role: Role.ADMIN,
        isActive: true,
        isEmailVerified: true,
        password: passwordHash,
      },
      create: {
        name: DEFAULT_ADMIN_NAME,
        email: DEFAULT_ADMIN_EMAIL,
        role: Role.ADMIN,
        isActive: true,
        isEmailVerified: true,
        password: passwordHash,
        profile: {
          create: {
            name: DEFAULT_ADMIN_NAME,
            dateOfBirth: new Date('1990-01-01'),
          },
        },
      },
    });
  },
};
