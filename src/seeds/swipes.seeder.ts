import { SwipeAction } from '../generated/prisma';
import type { SeedTask } from './types';
import { DEMO_EMAIL_DOMAIN, DEMO_FEMALE_EMAILS, DEMO_MALE_EMAILS } from './users.seeder';

// Fixed swipe matrix. w=women[index], m=men[index].
// Mutual LIKEs/SUPERLIKEs become matches in matches.seeder.
const SWIPE_PAIRS: Array<[string, string, SwipeAction]> = [
  // Women swiping on men
  [DEMO_FEMALE_EMAILS[0], DEMO_MALE_EMAILS[0], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[0], DEMO_MALE_EMAILS[1], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[0], DEMO_MALE_EMAILS[2], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[0], DEMO_MALE_EMAILS[3], SwipeAction.PASS],
  [DEMO_FEMALE_EMAILS[0], DEMO_MALE_EMAILS[9], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[1], DEMO_MALE_EMAILS[0], SwipeAction.SUPERLIKE],
  [DEMO_FEMALE_EMAILS[1], DEMO_MALE_EMAILS[1], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[1], DEMO_MALE_EMAILS[3], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[1], DEMO_MALE_EMAILS[4], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[2], DEMO_MALE_EMAILS[2], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[2], DEMO_MALE_EMAILS[4], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[2], DEMO_MALE_EMAILS[7], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[3], DEMO_MALE_EMAILS[1], SwipeAction.SUPERLIKE],
  [DEMO_FEMALE_EMAILS[3], DEMO_MALE_EMAILS[3], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[3], DEMO_MALE_EMAILS[5], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[3], DEMO_MALE_EMAILS[8], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[4], DEMO_MALE_EMAILS[4], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[4], DEMO_MALE_EMAILS[6], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[4], DEMO_MALE_EMAILS[2], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[5], DEMO_MALE_EMAILS[5], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[5], DEMO_MALE_EMAILS[7], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[5], DEMO_MALE_EMAILS[1], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[6], DEMO_MALE_EMAILS[6], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[6], DEMO_MALE_EMAILS[8], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[6], DEMO_MALE_EMAILS[0], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[7], DEMO_MALE_EMAILS[7], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[7], DEMO_MALE_EMAILS[9], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[7], DEMO_MALE_EMAILS[5], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[8], DEMO_MALE_EMAILS[0], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[8], DEMO_MALE_EMAILS[8], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[8], DEMO_MALE_EMAILS[3], SwipeAction.PASS],

  [DEMO_FEMALE_EMAILS[9], DEMO_MALE_EMAILS[9], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[9], DEMO_MALE_EMAILS[2], SwipeAction.LIKE],
  [DEMO_FEMALE_EMAILS[9], DEMO_MALE_EMAILS[1], SwipeAction.PASS],

  // Men swiping on women
  [DEMO_MALE_EMAILS[0], DEMO_FEMALE_EMAILS[0], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[0], DEMO_FEMALE_EMAILS[1], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[0], DEMO_FEMALE_EMAILS[8], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[0], DEMO_FEMALE_EMAILS[2], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[1], DEMO_FEMALE_EMAILS[0], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[1], DEMO_FEMALE_EMAILS[1], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[1], DEMO_FEMALE_EMAILS[3], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[1], DEMO_FEMALE_EMAILS[9], SwipeAction.SUPERLIKE],

  [DEMO_MALE_EMAILS[2], DEMO_FEMALE_EMAILS[0], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[2], DEMO_FEMALE_EMAILS[2], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[2], DEMO_FEMALE_EMAILS[9], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[2], DEMO_FEMALE_EMAILS[4], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[3], DEMO_FEMALE_EMAILS[1], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[3], DEMO_FEMALE_EMAILS[3], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[3], DEMO_FEMALE_EMAILS[6], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[4], DEMO_FEMALE_EMAILS[2], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[4], DEMO_FEMALE_EMAILS[4], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[4], DEMO_FEMALE_EMAILS[7], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[5], DEMO_FEMALE_EMAILS[3], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[5], DEMO_FEMALE_EMAILS[5], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[5], DEMO_FEMALE_EMAILS[9], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[6], DEMO_FEMALE_EMAILS[4], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[6], DEMO_FEMALE_EMAILS[6], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[6], DEMO_FEMALE_EMAILS[1], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[7], DEMO_FEMALE_EMAILS[5], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[7], DEMO_FEMALE_EMAILS[7], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[7], DEMO_FEMALE_EMAILS[3], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[8], DEMO_FEMALE_EMAILS[6], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[8], DEMO_FEMALE_EMAILS[8], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[8], DEMO_FEMALE_EMAILS[0], SwipeAction.PASS],

  [DEMO_MALE_EMAILS[9], DEMO_FEMALE_EMAILS[7], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[9], DEMO_FEMALE_EMAILS[9], SwipeAction.LIKE],
  [DEMO_MALE_EMAILS[9], DEMO_FEMALE_EMAILS[2], SwipeAction.PASS],
];

export const swipesSeeder: SeedTask = {
  name: 'demo-swipes',
  run: async ({ prisma }) => {
    const existing = await prisma.swipe.count({
      where: {
        fromUser: { email: { endsWith: DEMO_EMAIL_DOMAIN } },
      },
    });
    if (existing > 0) return;

    const allEmails = [...DEMO_FEMALE_EMAILS, ...DEMO_MALE_EMAILS];
    const users = await prisma.user.findMany({
      where: { email: { in: allEmails } },
      select: { id: true, email: true },
    });

    const emailToId = new Map(users.map((u) => [u.email, u.id]));

    const swipeData = SWIPE_PAIRS.flatMap(([fromEmail, toEmail, action]) => {
      const fromUserId = emailToId.get(fromEmail);
      const toUserId = emailToId.get(toEmail);
      if (!fromUserId || !toUserId) return [];
      return [{ fromUserId, toUserId, action }];
    });

    await prisma.swipe.createMany({ data: swipeData, skipDuplicates: true });
  },
};
