import { bootstrap } from '~/shared/bootstrap/index';
import { APP_CONSTANTS } from '~/shared/constants/app.constant';

/**
 * Bootstrap the NestJS Documentation
 */
void bootstrap({
  isDocsServer: true,
  swaggerOptions: {
    title: 'Chat API',
    description: 'API documentation for Chat API',
    version: '1.0.0',
    path: APP_CONSTANTS.SWAGGER_PREFIX,
    redocPath: APP_CONSTANTS.REDOC_PREFIX,
  },
});
