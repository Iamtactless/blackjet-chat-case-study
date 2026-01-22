import { DynamicModule, Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { AuthService } from '../../application/auth.service';
import { TokenService } from '../../application/token.service';
import { AuthConfig } from '../../domain/auth.interface';

import { JwtAuthGuard } from './jwt-auth.guard';
import { WebSocketAuthGuard } from './websocket-auth.guard';

@Global()
@Module({})
export class AuthModule {
  static forRoot(config: AuthConfig): DynamicModule {
    return {
      module: AuthModule,
      providers: [
        {
          provide: 'AUTH_CONFIG',
          useValue: config,
        },
        {
          provide: TokenService,
          useFactory: (authConfig: AuthConfig) => new TokenService(authConfig),
          inject: ['AUTH_CONFIG'],
        },
        {
          provide: AuthService,
          useFactory: (tokenService: TokenService) => new AuthService(tokenService),
          inject: [TokenService],
        },
        JwtAuthGuard,
        WebSocketAuthGuard,
      ],
      exports: [AuthService, TokenService, JwtAuthGuard, WebSocketAuthGuard],
    };
  }

  static forRootWithGlobalGuard(config: AuthConfig): DynamicModule {
    const module = this.forRoot(config);

    return {
      ...module,
      providers: [
        ...(module.providers || []),
        {
          provide: APP_GUARD,
          useClass: JwtAuthGuard,
        },
      ],
    };
  }
}
