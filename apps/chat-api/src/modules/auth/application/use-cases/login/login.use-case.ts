import { Logger } from '@blackjet/logger';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

import { LoginUseCaseInput, LoginUseCaseOutput } from './login.dto';

import {
  AdminWithCredentials,
  IAdminAuthRepository,
} from '~/modules/auth/domain/interfaces/admin-auth-repository.interface';
import { ITokenService } from '~/modules/auth/domain/interfaces/token-service.interface';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

@Injectable()
export class LoginUseCase {
  private readonly logger = new Logger(LoginUseCase.name);

  constructor(
    @Inject('IAdminAuthRepository')
    private readonly adminAuthRepository: IAdminAuthRepository,
    @Inject('ITokenService')
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: LoginUseCaseInput): Promise<LoginUseCaseOutput> {
    const { email, password, ipAddress, userAgent } = input;

    this.logger.debug('Login attempt', { email, ipAddress, userAgent });

    // 1. Find admin by email with credentials
    const admin = await this.adminAuthRepository.findByEmailWithCredentials(
      email,
    );
    if (!admin) {
      this.logger.warn('Login failed: admin not found', { email, ipAddress });
      throw new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Invalid email or password',
          error: 'INVALID_CREDENTIALS',
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    // 2. Check if account is active
    if (admin.inactiveAt) {
      this.logger.warn('Login failed: account inactive', { email, ipAddress });
      throw new HttpException(
        {
          statusCode: HttpStatus.FORBIDDEN,
          message: 'Account is inactive',
          error: 'ACCOUNT_INACTIVE',
        },
        HttpStatus.FORBIDDEN,
      );
    }

    // 3. Check if account is locked
    if (this.isAccountLocked(admin)) {
      const remainingMinutes = this.getRemainingLockoutMinutes(admin);
      this.logger.warn('Login failed: account locked', {
        email,
        ipAddress,
        remainingMinutes,
      });
      throw new HttpException(
        {
          statusCode: HttpStatus.LOCKED,
          message: `Account is locked. Try again in ${remainingMinutes} minute(s)`,
          error: 'ACCOUNT_LOCKED',
        },
        HttpStatus.LOCKED,
      );
    }

    // 4. Verify password
    const isPasswordValid = await this.verifyPassword(password, admin.password);
    if (!isPasswordValid) {
      await this.handleFailedLogin(admin);
      this.logger.warn('Login failed: invalid password', { email, ipAddress });
      throw new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: 'Invalid email or password',
          error: 'INVALID_CREDENTIALS',
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    // 5. Reset failed attempts on successful login
    await this.adminAuthRepository.resetFailedAttempts(admin.id);

    // 6. Generate tokens
    const tokens = await this.tokenService.generateAdminToken(admin);

    this.logger.info('Login successful', { adminId: admin.id, ipAddress });

    return {
      admin: {
        id: admin.id,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        roles: admin.roles,
        permissions: admin.permissions,
      },
      tokens: {
        accessToken: tokens.accessToken,
        expiresAt: tokens.expiresAt,
      },
    };
  }

  private async verifyPassword(
    plaintext: string,
    hashed: string,
  ): Promise<boolean> {
    try {
      return await argon2.verify(hashed, plaintext);
    } catch (error) {
      this.logger.error('Password verification error', { error });
      return false;
    }
  }

  private isAccountLocked(admin: AdminWithCredentials): boolean {
    if (!admin.lockoutUntil) return false;
    return admin.lockoutUntil > new Date();
  }

  private getRemainingLockoutMinutes(admin: AdminWithCredentials): number {
    if (!admin.lockoutUntil) return 0;
    const remaining = admin.lockoutUntil.getTime() - Date.now();
    return Math.max(1, Math.ceil(remaining / (1000 * 60)));
  }

  private async handleFailedLogin(admin: AdminWithCredentials): Promise<void> {
    const newFailedAttempts = (admin.failedAttempts ?? 0) + 1;
    let lockoutUntil: Date | null = null;

    if (newFailedAttempts >= MAX_FAILED_ATTEMPTS) {
      lockoutUntil = new Date(
        Date.now() + LOCKOUT_DURATION_MINUTES * 60 * 1000,
      );
      this.logger.warn('Account locked due to too many failed attempts', {
        adminId: admin.id,
        failedAttempts: newFailedAttempts,
        lockoutUntil,
      });
    }

    await this.adminAuthRepository.updateFailedAttempts(
      admin.id,
      newFailedAttempts,
      lockoutUntil,
    );
  }
}
