import { config } from '@config/config';
import { Logger } from '@config/logger';
import admin from 'firebase-admin';

class PushService {
  private readonly log: Logger;

  constructor() {
    this.log = new Logger('PushService');

    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: config.FIREBASE_PROJECT_ID,
          clientEmail: config.FIREBASE_CLIENT_EMAIL,
          privateKey: config.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    }
  }

  public async send(token: string, title: string, body: string, data?: Record<string, string>) {
    try {
      return await admin.messaging().send({ token, notification: { title, body }, data });
    } catch (error) {
      this.log.error('Error sending push notification', error, 'PushService');
      throw error;
    }
  }
}

export const pushService = new PushService();
