import { INestApplication } from '@nestjs/common';

import { ConfigService } from '~/shared/config/config.service';
import { RedisPropagatorService } from '~/shared/infrastructure/redis-propagator/redis-propagator.service';
import { SocketStateAdapter } from '~/shared/infrastructure/socket-state/socket-state.adapter';
import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

/**
 * Initializes the WebSocket adapters for the NestJS application.
 */
export const initAdapters = (
  app: INestApplication,
  config: ConfigService,
): INestApplication => {
  const socketStateService = app.get(SocketStateService);
  const redisPropagatorService = app.get(RedisPropagatorService);

  app.useWebSocketAdapter(
    new SocketStateAdapter(
      app,
      socketStateService,
      redisPropagatorService,
      config,
    ),
  );

  return app;
};
