import { Global, Module } from '@nestjs/common';

import { ConfigService } from '~/shared/config/config.service';
import { CacheService } from '~/shared/infrastructure/cache/cache.service';

@Global()
@Module({
  providers: [ConfigService, CacheService],
  exports: [CacheService],
})
export class CacheModule {}
