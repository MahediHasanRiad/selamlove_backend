import type { SeedTask } from './types';
import { adminSeeder } from './admin.seeder';
import { usersSeeder } from './users.seeder';
import { swipesSeeder } from './swipes.seeder';
import { matchesSeeder } from './matches.seeder';
import { subscriptionsSeeder } from './subscriptions.seeder';

export const seedTasks: SeedTask[] = [
  adminSeeder,
  usersSeeder,
  swipesSeeder,
  matchesSeeder,
  subscriptionsSeeder,
];
