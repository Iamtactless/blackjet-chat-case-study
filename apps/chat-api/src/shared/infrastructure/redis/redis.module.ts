import { Global, Module } from '@nestjs/common';

import { ConfigService } from '~/shared/config/config.service';
import { RedisService } from '~/shared/infrastructure/redis/redis.service';

@Global()
@Module({
  providers: [ConfigService, RedisService],
  exports: [RedisService],
})
export class RedisModule {}
