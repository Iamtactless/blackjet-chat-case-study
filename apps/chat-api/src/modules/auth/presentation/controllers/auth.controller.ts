import { Public } from '@blackjet/auth';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';

import { LoginUseCase } from '~/modules/auth/application/use-cases/login/login.use-case';
import {
  LoginRequestDto,
  LoginResponseDto,
} from '~/modules/auth/presentation/dtos/login.dto';
import { createSuccessResponse } from '~/shared/common/interfaces/api-response.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly loginUseCase: LoginUseCase) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginRequestDto,
    @Req() request: Request,
  ): Promise<ReturnType<typeof createSuccessResponse<LoginResponseDto>>> {
    const ipAddress = this.getClientIp(request);
    const userAgent = request.headers['user-agent'] || 'unknown';

    const result = await this.loginUseCase.execute({
      email: loginDto.email,
      password: loginDto.password,
      ipAddress,
      userAgent,
    });

    return createSuccessResponse({
      data: {
        admin: result.admin,
        tokens: result.tokens,
      },
      message: 'Login successful',
      statusCode: HttpStatus.OK,
    });
  }

  private getClientIp(request: Request): string {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }
    if (Array.isArray(forwarded) && forwarded.length > 0) {
      return forwarded[0].split(',')[0].trim();
    }
    return request.ip || request.socket.remoteAddress || 'unknown';
  }
}
