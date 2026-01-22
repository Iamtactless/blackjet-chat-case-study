import 'module-alias/register';
import { bootstrap } from '~/shared/bootstrap/index';
import { APP_CONSTANTS } from '~/shared/constants/app.constant';

/**
 * Bootstrap the NestJS application
 */
void bootstrap({
  globalPrefix: APP_CONSTANTS.GLOBAL_PREFIX,
  enableSocketIO: true,
});
