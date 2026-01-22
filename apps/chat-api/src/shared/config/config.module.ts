import { Module } from '@nestjs/common';

import { ConfigService } from './config.service';

@Module({
  providers: [
    ConfigService, // Direct class registration
    {
      provide: 'ConfigService',
      useExisting: ConfigService, // Use existing instance
    },
  ],
  exports: [
    ConfigService,
    {
      provide: 'ConfigService',
      useExisting: ConfigService,
    },
  ],
})
export class ConfigModule {}
