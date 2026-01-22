import { Module } from '@nestjs/common';

import { RedisPropagatorModule } from '../redis-propagator/redis-propagator.module';

import { CrossNamespaceService } from './cross-namespace.service';

@Module({
  imports: [RedisPropagatorModule],
  providers: [CrossNamespaceService],
  exports: [CrossNamespaceService],
})
export class CrossNamespaceModule {}
