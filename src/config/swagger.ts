import { config } from '@config/config';
import swaggerJsdoc from 'swagger-jsdoc';
import type { Options } from 'swagger-jsdoc';

const swaggerOptions: Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'SelamLove API',
      version: '1.0.0',
      description: 'OpenAPI documentation for the SelamLove REST API.',
    },
    servers: [
      {
        url: config.API_URL,
        description: `${config.NODE_ENV} server`,
      },
      {
        url: `http://localhost:${config.PORT}`,
        description: 'Local development server',
      },
    ],
  },
  apis: ['src/docs/openapi/**/*.yml'],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);
