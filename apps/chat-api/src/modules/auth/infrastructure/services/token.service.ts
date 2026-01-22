import { generateUUID } from '@blackjet/uuid';
import { AdminJwtPayload, MultiTokenService } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { AdminWithCredentials } from '~/modules/auth/domain/interfaces/admin-auth-repository.interface';
import {
  ITokenService,
  TokenResult,
} from '~/modules/auth/domain/interfaces/token-service.interface';

@Injectable()
export class TokenService implements ITokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(private readonly multiTokenService: MultiTokenService) {}

  async generateAdminToken(admin: AdminWithCredentials): Promise<TokenResult> {
    const sessionId = generateUUID();

    const payload: Omit<AdminJwtPayload, 'iat' | 'exp' | 'iss' | 'aud'> = {
      sub: admin.id,
      type: 'admin',
      email: admin.email,
      name: this.getFullName(admin),
      sessionId,
      roles: admin.roles,
      permissions: admin.permissions,
    };

    this.logger.debug('Generating admin token', {
      adminId: admin.id,
      sessionId,
      rolesCount: admin.roles.length,
      permissionsCount: admin.permissions.length,
    });

    const tokenPair = await this.multiTokenService.generateTokens(payload);

    return {
      accessToken: tokenPair.accessToken,
      expiresAt: tokenPair.expiresAt,
    };
  }

  private getFullName(admin: AdminWithCredentials): string {
    if (admin.lastName) {
      return `${admin.firstName} ${admin.lastName}`;
    }
    return admin.firstName;
  }
}
