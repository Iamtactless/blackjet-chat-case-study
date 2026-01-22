import { Module } from '@nestjs/common';

import { CrossNamespaceModule } from './infrastructure/cross-namespace/cross-namespace.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { ConfigModule } from './config/config.module';

import { CacheModule } from '~/shared//infrastructure/cache/cache.module';
import { RedisPropagatorModule } from '~/shared/infrastructure/redis-propagator/redis-propagator.module';
import { RedisModule } from '~/shared/infrastructure/redis/redis.module';
import { S3Module } from '~/shared/infrastructure/s3/s3.module';
import { SocketStateModule } from '~/shared/infrastructure/socket-state/socket-state.module';

@Module({
  imports: [
    CacheModule,
    RedisModule,
    S3Module,
    RedisPropagatorModule,
    SocketStateModule,
    CrossNamespaceModule,
    DatabaseModule,
    ConfigModule,
  ],
  providers: [],
  exports: [
    // Infrastructure
    ConfigModule,
    CacheModule,
    RedisModule,
    S3Module,
    RedisPropagatorModule,
    SocketStateModule,
    CrossNamespaceModule,
    DatabaseModule,
  ],
})
export class SharedModule {}
