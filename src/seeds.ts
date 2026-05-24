import { config } from '@config/config';
import { disconnectDatabase, prisma } from '@config/db';
import { seedTasks } from './seeds/index';

const seed = async (): Promise<void> => {
  config.logger.info('Starting database seed...');

  for (const task of seedTasks) {
    config.logger.info(`Running ${task.name} seeder...`);
    await task.run({ prisma });
  }

  config.logger.info('Database seed completed.');
};

void seed()
  .catch((error) => {
    config.logger.error('Failed to seed database', error, 'seed');
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
