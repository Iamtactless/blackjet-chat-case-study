import * as crypto from 'crypto';

import { Logger } from '@blackjet/logger';
import * as jwt from 'jsonwebtoken';

import {
  AdminJwtPayload,
  AuthConfig,
  ITokenService,
  JwtPayload,
  TokenPair,
  UserJwtPayload,
} from '../domain/auth.interface';
import {
  AUTH_ERROR_MESSAGES,
  InvalidAuthConfigException,
  InvalidTokenException,
  TokenExpiredException,
} from '../exceptions/auth.exception';

export class TokenService implements ITokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(private readonly config: AuthConfig) {
    this.validateConfig();
  }

  async generateTokens(payload: JwtPayload): Promise<TokenPair> {
    try {
      const accessToken = this.sign(payload, this.config.expiresIn || '1h');
      const expiresAt = this.calculateExpiresAt(this.config.expiresIn || '1h');

      return {
        accessToken,
        expiresAt,
      };
    } catch (error) {
      this.logger.error('Failed to generate tokens', { error });
      throw new InvalidTokenException('Failed to generate tokens');
    }
  }

  async verifyToken(token: string): Promise<JwtPayload> {
    try {
      const verifyOptions: jwt.VerifyOptions = {
        algorithms: [this.config.algorithm || 'HS256'] as jwt.Algorithm[],
      };

      // Only add issuer and audience if they are defined
      if (this.config.issuer) {
        verifyOptions.issuer = this.config.issuer;
      }
      if (this.config.audience) {
        verifyOptions.audience = this.config.audience;
      }

      const decoded = jwt.verify(token, this.config.secret, verifyOptions);

      const payload = decoded as JwtPayload;

      return payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenExpiredException();
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new InvalidTokenException();
      }
      throw error;
    }
  }

  generateRefreshToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  decodeToken(token: string): JwtPayload | null {
    try {
      return jwt.decode(token) as JwtPayload;
    } catch {
      return null;
    }
  }

  private sign(payload: JwtPayload, expiresIn: string): string {
    const payloadWithoutNonSerializable = {
      ...payload,
    };

    const signOptions: jwt.SignOptions = {
      algorithm: this.config.algorithm || 'HS256',
      expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
    };

    // Only add issuer and audience if they are defined
    if (this.config.issuer) {
      signOptions.issuer = this.config.issuer;
    }
    if (this.config.audience) {
      signOptions.audience = this.config.audience;
    }

    return jwt.sign(payloadWithoutNonSerializable, this.config.secret, signOptions);
  }

  private calculateExpiresAt(expiresIn: string): Date {
    const seconds = this.parseExpirationTime(expiresIn);
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + seconds);
    return expiresAt;
  }

  private parseExpirationTime(expiration: string): number {
    const match = expiration.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new InvalidAuthConfigException('Invalid expiration time format');
    }

    const [, value, unit] = match;
    const numValue = parseInt(value, 10);

    switch (unit) {
      case 's':
        return numValue;
      case 'm':
        return numValue * 60;
      case 'h':
        return numValue * 3600;
      case 'd':
        return numValue * 86400;
      default:
        throw new InvalidAuthConfigException('Invalid expiration time unit');
    }
  }

  private validateConfig(): void {
    if (!this.config.secret) {
      throw new InvalidAuthConfigException(AUTH_ERROR_MESSAGES.MISSING_SECRET);
    }

    if (!['admin', 'user'].includes(this.config.authType)) {
      throw new InvalidAuthConfigException(AUTH_ERROR_MESSAGES.INVALID_AUTH_TYPE);
    }
  }

  isAdminPayload(payload: JwtPayload): payload is AdminJwtPayload {
    return this.config.authType === 'admin' && 'email' in payload && 'sessionId' in payload;
  }

  isUserPayload(payload: JwtPayload): payload is UserJwtPayload {
    return this.config.authType === 'user' && '_id' in payload && 'tokenId' in payload;
  }
}
