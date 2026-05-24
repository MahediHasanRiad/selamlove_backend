import ejs from 'ejs';
import path from 'path';
import { Logger } from '@config/logger';
import { BadRequestError } from '@global/helpers/error-handler';

interface ITemplateData {
  [key: string]: string | number | boolean | undefined;
}

class TemplateService {
  private readonly log: Logger;

  private readonly templatesDir: string = path.join(__dirname, 'templates');

  constructor() {
    this.log = new Logger('TemplateService');
  }

  public async render(templateName: string, data: ITemplateData): Promise<string> {
    try {
      const templatePath = path.join(this.templatesDir, templateName, 'index.ejs');

      const html = await ejs.renderFile(templatePath, data, {
        async: true,
        cache: process.env.NODE_ENV === 'production',
      });

      return html;
    } catch (error) {
      this.log.error(`Failed to render template: ${templateName}`, {
        error: (error as Error).message,
      });
      throw new BadRequestError('TEMPLATE_RENDERING_FAILED');
    }
  }
}

export const templateService = new TemplateService();
