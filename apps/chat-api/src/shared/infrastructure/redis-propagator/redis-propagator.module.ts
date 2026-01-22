import { Module } from '@nestjs/common';

import { RedisPropagatorService } from './redis-propagator.service';

import { RedisModule } from '~/shared/infrastructure/redis/redis.module';
import { SocketStateModule } from '~/shared/infrastructure/socket-state/socket-state.module';

@Module({
  imports: [RedisModule, SocketStateModule],
  providers: [RedisPropagatorService],
  exports: [RedisPropagatorService],
})
export class RedisPropagatorModule {}
