import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';

import { LoginUseCase } from './application/use-cases/login/login.use-case';
import { AdminAuthRepository } from './infrastructure/repositories/admin-auth.repository';
import { TokenService } from './infrastructure/services/token.service';
import { AuthController } from './presentation/controllers/auth.controller';

import { SharedModule } from '~/shared/shared.module';
import { json, urlencoded } from 'express';

@Module({
  imports: [SharedModule],
  controllers: [AuthController],
  providers: [
    // Use cases
    LoginUseCase,

    // Repositories
    AdminAuthRepository,
    {
      provide: 'IAdminAuthRepository',
      useExisting: AdminAuthRepository,
    },

    // Services
    TokenService,
    {
      provide: 'ITokenService',
      useExisting: TokenService,
    },
  ],
  exports: [LoginUseCase],
})
export class AuthModule {}
