import { Logger } from '@blackjet/logger';

import { AuthUser, IAuthService, JwtPayload } from '../domain/auth.interface';
import { InvalidTokenException, MissingTokenException } from '../exceptions/auth.exception';

import { TokenService } from './token.service';

export class AuthService implements IAuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly tokenService: TokenService) {}

  async authenticate(token: string): Promise<AuthUser> {
    if (!token) {
      throw new MissingTokenException();
    }

    try {
      const payload = await this.tokenService.verifyToken(token);
      const user = this.mapPayloadToUser(payload);

      this.logger.debug('User authenticated successfully', {
        userId: user.id,
        authType: this.tokenService['config'].authType,
      });

      return user;
    } catch (error) {
      this.logger.error('Authentication failed', { error });
      throw error;
    }
  }

  async validateUser(payload: JwtPayload): Promise<boolean> {
    try {
      if (this.tokenService.isAdminPayload(payload)) {
        return this.validateAdminPayload(payload);
      }

      if (this.tokenService.isUserPayload(payload)) {
        return this.validateUserPayload(payload);
      }

      return false;
    } catch (error) {
      this.logger.error('User validation failed', { error });
      return false;
    }
  }

  extractTokenFromHeader(authHeader?: string): string | undefined {
    if (!authHeader) {
      return undefined;
    }

    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' ? token : undefined;
  }

  getAuthType(token: string): 'admin' | 'user' | null {
    try {
      const payload = this.tokenService.decodeToken(token);
      if (!payload) return null;

      if (this.tokenService.isAdminPayload(payload)) {
        return 'admin';
      }
      if (this.tokenService.isUserPayload(payload)) {
        return 'user';
      }
      return null;
    } catch {
      return null;
    }
  }

  private mapPayloadToUser(payload: JwtPayload): AuthUser {
    if (this.tokenService.isAdminPayload(payload)) {
      return {
        id: payload.sub,
        type: 'admin',
        email: payload.email,
        sessionId: payload.sessionId,
      };
    }

    if (this.tokenService.isUserPayload(payload)) {
      return {
        id: payload._id,
        type: 'user',
        tokenId: payload.tokenId,
      };
    }

    throw new InvalidTokenException('Invalid token payload structure');
  }

  private validateAdminPayload(payload: JwtPayload): boolean {
    if (!this.tokenService.isAdminPayload(payload)) {
      return false;
    }

    return !!(payload.sub && payload.email && payload.sessionId && Array.isArray(payload.roles));
  }

  private validateUserPayload(payload: JwtPayload): boolean {
    if (!this.tokenService.isUserPayload(payload)) {
      return false;
    }

    return !!(payload._id && payload.tokenId);
  }
}
