import { DynamicModule, Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { MultiAuthService } from '../../application/multi-auth.service';
import { MultiTokenService } from '../../application/multi-token.service';
import { MultiAuthConfig } from '../../domain/auth.interface';

import { MultiJwtAuthGuard } from './multi-jwt-auth.guard';
import { MultiWebSocketAuthGuard } from './multi-websocket-auth.guard';

@Global()
@Module({})
export class MultiAuthModule {
  static forRoot(config: MultiAuthConfig): DynamicModule {
    return {
      module: MultiAuthModule,
      providers: [
        {
          provide: 'MULTI_AUTH_CONFIG',
          useValue: config,
        },
        {
          provide: MultiTokenService,
          useFactory: (authConfig: MultiAuthConfig) => new MultiTokenService(authConfig),
          inject: ['MULTI_AUTH_CONFIG'],
        },
        {
          provide: MultiAuthService,
          useFactory: (tokenService: MultiTokenService) => new MultiAuthService(tokenService),
          inject: [MultiTokenService],
        },
        MultiJwtAuthGuard,
        MultiWebSocketAuthGuard,
      ],
      exports: [MultiAuthService, MultiTokenService, MultiJwtAuthGuard, MultiWebSocketAuthGuard],
    };
  }

  static forRootWithGlobalGuard(config: MultiAuthConfig): DynamicModule {
    const module = this.forRoot(config);

    return {
      ...module,
      providers: [
        ...(module.providers || []),
        {
          provide: APP_GUARD,
          useClass: MultiJwtAuthGuard,
        },
      ],
    };
  }
}
