import 'module-alias/register';
import { Application } from './app';
import { config } from '@config/config';
import { connectDatabase } from '@config/db';

const startApplication = async (): Promise<void> => {
  const application = new Application();

  await connectDatabase();
  config.logger.info('Database connected');

  application.start();
};

void startApplication().catch((error) => {
  config.logger.error('Failed to start application', error, 'Bootstrap');
  process.exit(1);
});
