import { Global, Module } from '@nestjs/common';

import { S3SdkProvider, S3_SDK_TOKEN } from './s3.provider';

import { ConfigModule } from '~/shared/config/config.module';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [S3SdkProvider],
  exports: [S3_SDK_TOKEN],
})
export class S3Module {}
