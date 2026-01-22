import * as crypto from 'crypto';

import { Logger } from '@blackjet/logger';
import * as jwt from 'jsonwebtoken';

import {
  AdminJwtPayload,
  BaseAuthConfig,
  ITokenService,
  JwtPayload,
  MultiAuthConfig,
  TokenPair,
  UserJwtPayload,
  UserType,
} from '../domain/auth.interface';
import {
  InvalidAuthConfigException,
  InvalidTokenException,
  TokenExpiredException,
} from '../exceptions/auth.exception';

export class MultiTokenService implements ITokenService {
  private readonly logger = new Logger(MultiTokenService.name);
  private readonly adminConfig?: BaseAuthConfig;
  private readonly userConfig?: BaseAuthConfig;

  constructor(private readonly config: MultiAuthConfig) {
    this.validateConfig();
    this.adminConfig = config.admin;
    this.userConfig = config.user;
  }

  async generateTokens(
    payload: Omit<JwtPayload, 'iat' | 'exp' | 'iss' | 'aud'>,
  ): Promise<TokenPair> {
    try {
      const authType = payload.type;
      const config = this.getConfigForType(authType);

      if (!config) {
        throw new InvalidAuthConfigException(`No configuration for auth type: ${authType}`);
      }

      const accessToken = this.sign(payload as JwtPayload, config.expiresIn || '1h', config);
      const expiresAt = this.calculateExpiresAt(config.expiresIn || '1h');

      return {
        accessToken,
        expiresAt,
      };
    } catch (error) {
      this.logger.error('Failed to generate tokens', { error });
      throw new InvalidTokenException('Failed to generate tokens');
    }
  }

  async verifyToken(token: string, expectedType?: UserType): Promise<JwtPayload> {
    // First, decode to get the type
    const decoded = this.decodeToken(token);
    if (!decoded) {
      throw new InvalidTokenException('Cannot decode token');
    }

    // Check if type matches expected type
    if (expectedType && decoded.type !== expectedType) {
      throw new InvalidTokenException(`Expected ${expectedType} token but got ${decoded.type}`);
    }

    // Get the appropriate config
    const config = this.getConfigForType(decoded.type);
    if (!config) {
      throw new InvalidAuthConfigException(`No configuration for auth type: ${decoded.type}`);
    }

    try {
      // Build verify options - make issuer and audience optional
      const verifyOptions: jwt.VerifyOptions = {
        algorithms: [config.algorithm || 'HS256'],
      };

      // Only add issuer and audience if they are configured
      if (config.issuer) {
        verifyOptions.issuer = config.issuer;
      }
      if (config.audience) {
        verifyOptions.audience = config.audience;
      }

      this.logger.debug('Verifying token', {
        type: decoded.type,
        hasIssuer: !!config.issuer,
        hasAudience: !!config.audience,
        algorithm: config.algorithm || 'HS256',
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payload = jwt.verify(token, config.secret, verifyOptions) as any;

      // Add the determined type if it was missing from the original token
      if (!payload.type && decoded.type) {
        payload.type = decoded.type;
      }

      return payload as JwtPayload;
    } catch (error) {
      this.logger.error('Token verification failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        type: decoded.type,
        tokenExp: decoded.exp,
        tokenIat: decoded.iat,
      });

      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenExpiredException();
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new InvalidTokenException(`JWT verification failed: ${error.message}`);
      }
      throw error;
    }
  }

  generateRefreshToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  decodeToken(token: string): JwtPayload | null {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const decoded = jwt.decode(token) as any;
      if (!decoded) {
        return null;
      }

      // If type is missing, try to determine it from the payload structure
      if (!decoded.type) {
        if ('sessionId' in decoded && 'roles' in decoded && 'permissions' in decoded) {
          // This is an admin token
          decoded.type = 'admin';
          this.logger.debug('Determined token type as admin from payload structure');
        } else if ('_id' in decoded && 'tokenId' in decoded) {
          // This is a user token
          decoded.type = 'user';
          this.logger.debug('Determined token type as user from payload structure');
        } else {
          this.logger.warn('Cannot determine token type from payload structure', {
            hasSessionId: 'sessionId' in decoded,
            hasRoles: 'roles' in decoded,
            hasPermissions: 'permissions' in decoded,
            has_id: '_id' in decoded,
            hasTokenId: 'tokenId' in decoded,
          });
          return null;
        }
      }

      return decoded as JwtPayload;
    } catch (error) {
      this.logger.error('Error decoding token', { error });
      return null;
    }
  }

  private sign(payload: JwtPayload, expiresIn: string, config: BaseAuthConfig): string {
    const payloadWithoutNonSerializable = {
      ...payload,
    };

    const signOptions: jwt.SignOptions = {
      algorithm: config.algorithm || 'HS256',
      expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
    };
    // Only add issuer and audience if they are configured
    if (config.issuer) {
      signOptions.issuer = config.issuer;
    }
    if (config.audience) {
      signOptions.audience = config.audience;
    }

    return jwt.sign(payloadWithoutNonSerializable, config.secret, signOptions);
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
    if (!this.config.admin && !this.config.user) {
      throw new InvalidAuthConfigException(
        'At least one auth configuration (admin or user) is required',
      );
    }

    if (this.config.admin && !this.config.admin.secret) {
      throw new InvalidAuthConfigException('Admin JWT secret is required');
    }

    if (this.config.user && !this.config.user.secret) {
      throw new InvalidAuthConfigException('User JWT secret is required');
    }
  }

  private getConfigForType(type: 'admin' | 'user'): BaseAuthConfig | undefined {
    return type === 'admin' ? this.adminConfig : this.userConfig;
  }

  isAdminPayload(payload: JwtPayload): payload is AdminJwtPayload {
    return payload.type === 'admin' && 'email' in payload && 'sessionId' in payload;
  }

  isUserPayload(payload: JwtPayload): payload is UserJwtPayload {
    return payload.type === 'user' && '_id' in payload && 'tokenId' in payload;
  }
}
