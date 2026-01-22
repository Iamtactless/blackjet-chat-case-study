import { Module } from '@nestjs/common';

import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Module({
  providers: [SocketStateService],
  exports: [SocketStateService],
})
export class SocketStateModule {}
