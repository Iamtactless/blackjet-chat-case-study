import { Module } from '@nestjs/common';

import { GstRatesRepository } from '../../repositories/gst-rates.repository';

import { GstRatesService } from './gst-rates.service';

@Module({
  providers: [GstRatesService, GstRatesRepository],
  exports: [GstRatesService],
})
export class GstRatesModule {}
