import { authRoutes } from '@feature/auth/auth.routes';
import { adminRoutes } from '@feature/admin/admin.routes';
import { healthRoutes } from '@feature/health/health.routes';
import { profileRoutes } from '@feature/profile/profile.routes';
import { kycRoutes } from '@feature/kyc/kyc.routes';
import { reportRoutes } from '@feature/report/report.routes';
import { settingsRoutes } from '@feature/settings/settings.routes';
import { helpRoutes } from '@feature/help/help.routes';
import { discoveryRoutes } from '@feature/discovery/discovery.routes';
import { matchRoutes } from '@feature/match/match.routes';
import { subscriptionRoutes } from '@feature/subscription/subscription.routes';
import { chatRoutes } from '@feature/chat/chat.routes';
import { notificationsRoutes } from '@feature/notifications/notifications.routes';
import '@service/queues/email.queue';
import '@service/queues/cleanup.queue';
import '@service/queues/chat.queue';
import '@service/queues/notification.queue';
import { serverAdapter } from '@service/queues/base.queue';

import type { Application } from 'express';

const BASE_PATH = '/api/v1';

export default (app: Application) => {
  const routes = () => {
    app.use('/queues', serverAdapter.getRouter());
    app.use('', healthRoutes.root());
    app.use('', healthRoutes.health());
    app.use('', healthRoutes.env());
    app.use('', healthRoutes.fiboRoutes());

    app.use(BASE_PATH, authRoutes.routes());
    app.use(`${BASE_PATH}/admin`, adminRoutes.routes());
    app.use(`${BASE_PATH}/profile`, profileRoutes.routes());
    app.use(`${BASE_PATH}/kyc`, kycRoutes.routes());
    app.use(`${BASE_PATH}/reports`, reportRoutes.routes());
    app.use(`${BASE_PATH}/settings`, settingsRoutes.routes());
    app.use(`${BASE_PATH}/help`, helpRoutes.routes());
    app.use(`${BASE_PATH}/discovery`, discoveryRoutes.routes());
    app.use(`${BASE_PATH}/matches`, matchRoutes.routes());
    app.use(`${BASE_PATH}/subscriptions`, subscriptionRoutes.routes());
    app.use(`${BASE_PATH}/chat`, chatRoutes.routes());
    app.use(`${BASE_PATH}/notifications`, notificationsRoutes.routes());
  };

  routes();
};
