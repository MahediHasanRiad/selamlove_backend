import type { Transporter } from 'nodemailer';
import nodemailer from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';
import { config } from '@config/config';
import { Logger } from '@config/logger';
import { BadRequestError } from '@global/helpers/error-handler';
import { templateService } from './template.service';

interface IMailOptions {
  to: string;
  subject: string;
  html: string;
}

export interface IEmailPayload {
  receiverEmail: string;
  subject: string;
  templateName: string;
  templateData: Record<string, string | number | boolean>;
}

class MailTransport {
  private transporter: Transporter<SMTPTransport.SentMessageInfo>;
  private readonly log: Logger;

  constructor() {
    this.log = new Logger('MailService');

    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: config.GOOGLE_EMAIL_USER,
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
        refreshToken: config.GOOGLE_REFRESH_TOKEN,
      },
    });

    // Verify once on startup
    this.transporter
      .verify()
      .then(() => this.log.info('Gmail transporter ready'))
      .catch((err) => this.log.error('Gmail transporter failed', { error: err.message }));
  }

  public async send({ to, subject, html }: IMailOptions): Promise<void> {
    try {
      const info = await this.transporter.sendMail({
        from: `${config.APP_NAME} <${config.GOOGLE_EMAIL_USER}>`,
        to,
        subject,
        html,
      });

      this.log.info('Email sent', {
        to,
        subject,
        messageId: info.messageId,
      });
    } catch (error) {
      this.log.error('Email sending failed', {
        to,
        subject,
        error: (error as Error).message,
      });

      throw new BadRequestError('Failed to send email');
    }
  }

  public async sendEmail(payload: IEmailPayload): Promise<void> {
    const { receiverEmail, subject, templateName, templateData } = payload;

    try {
      const html = await templateService.render(templateName, {
        ...templateData,
        appName: config.APP_NAME,
        subject,
      });
      await this.send({ to: receiverEmail, subject, html });
    } catch (error) {
      this.log.error('Failed to send templated email', {
        receiverEmail,
        subject,
        templateName,
        error: (error as Error).message,
      });

      throw new BadRequestError('Failed to send email');
    }
  }
}

export const mailTransport = new MailTransport();
