import { Module } from '@nestjs/common';

import { TransactionManagerService } from './transaction-manager.service';
import { DatabaseService } from './database.service';

import { ConfigModule } from '~/shared/config/config.module';

@Module({
  imports: [ConfigModule],
  providers: [
    DatabaseService,
    {
      provide: 'DatabaseService',
      useExisting: DatabaseService,
    },
    TransactionManagerService,
  ],
  exports: [
    DatabaseService,
    {
      provide: 'DatabaseService',
      useExisting: DatabaseService,
    },
    TransactionManagerService,
  ],
})
export class DatabaseModule {}
