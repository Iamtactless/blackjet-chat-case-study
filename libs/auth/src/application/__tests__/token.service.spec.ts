import * as jwt from 'jsonwebtoken';

import { AdminJwtPayload, UserJwtPayload } from '../../domain/auth.interface';
import {
  InvalidAuthConfigException,
  InvalidTokenException,
  TokenExpiredException,
} from '../../exceptions/auth.exception';
import { TokenService } from '../token.service';

describe('TokenService', () => {
  let tokenService: TokenService;
  const mockSecret = 'test-secret-key';

  beforeEach(() => {
    tokenService = new TokenService({
      secret: mockSecret,
      authType: 'admin',
      expiresIn: '1h',
    });
  });

  describe('constructor', () => {
    it('should throw error if secret is missing', () => {
      expect(() => {
        new TokenService({
          secret: '',
          authType: 'admin',
        });
      }).toThrow(InvalidAuthConfigException);
    });

    it('should throw error if authType is invalid', () => {
      expect(() => {
        new TokenService({
          secret: mockSecret,
          authType: 'invalid' as 'admin' | 'user',
        });
      }).toThrow(InvalidAuthConfigException);
    });
  });

  describe('generateTokens', () => {
    it('should generate valid token pair for admin', async () => {
      const payload: AdminJwtPayload = {
        sub: 'admin-123',
        email: 'admin@example.com',
        name: 'Test Admin',
        sessionId: 'session-123',
        type: 'admin',
        roles: ['admin'],
        permissions: [],
      };

      const result = await tokenService.generateTokens(payload);

      expect(result.accessToken).toBeDefined();
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());

      // Verify the token
      const decoded = jwt.verify(result.accessToken, mockSecret) as AdminJwtPayload;
      expect(decoded.sub).toBe(payload.sub);
      expect(decoded.email).toBe(payload.email);
    });

    it('should generate valid token pair for user', async () => {
      const userTokenService = new TokenService({
        secret: mockSecret,
        authType: 'user',
        expiresIn: '2h',
      });

      const payload: UserJwtPayload = {
        type: 'user',
        sub: 'user-123',
        _id: 'user-123',
        tokenId: 'token-123',
      };

      const result = await userTokenService.generateTokens(payload);

      expect(result.accessToken).toBeDefined();
      expect(result.expiresAt).toBeInstanceOf(Date);

      const decoded = jwt.verify(result.accessToken, mockSecret) as UserJwtPayload;
      expect(decoded._id).toBe(payload._id);
      expect(decoded.tokenId).toBe(payload.tokenId);
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token', async () => {
      const payload: AdminJwtPayload = {
        sub: 'admin-123',
        email: 'admin@example.com',
        name: 'Test Admin',
        sessionId: 'session-123',
        roles: ['admin'],
        type: 'admin',
        permissions: [],
      };

      const token = jwt.sign(payload, mockSecret, { expiresIn: '1h' });
      const result = (await tokenService.verifyToken(token)) as AdminJwtPayload;

      expect(result.sub).toBe(payload.sub);
      expect(result.email).toBe(payload.email);
    });

    it('should throw TokenExpiredException for expired token', async () => {
      const payload = { sub: 'admin-123' };
      const token = jwt.sign(payload, mockSecret, { expiresIn: '-1h' });

      await expect(tokenService.verifyToken(token)).rejects.toThrow(TokenExpiredException);
    });

    it('should throw InvalidTokenException for invalid token', async () => {
      const invalidToken = 'invalid.token.here';

      await expect(tokenService.verifyToken(invalidToken)).rejects.toThrow(InvalidTokenException);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a random refresh token', () => {
      const token1 = tokenService.generateRefreshToken();
      const token2 = tokenService.generateRefreshToken();

      expect(token1).toHaveLength(64);
      expect(token2).toHaveLength(64);
      expect(token1).not.toBe(token2);
    });
  });

  describe('decodeToken', () => {
    it('should decode valid token without verification', () => {
      const payload = { sub: 'admin-123', email: 'admin@example.com' };
      const token = jwt.sign(payload, 'different-secret');

      const decoded = tokenService.decodeToken(token) as AdminJwtPayload;

      expect(decoded?.sub).toBe(payload.sub);
      expect(decoded?.email).toBe(payload.email);
    });

    it('should return null for invalid token', () => {
      const decoded = tokenService.decodeToken('invalid.token');
      expect(decoded).toBeNull();
    });
  });

  describe('isAdminPayload', () => {
    it('should return true for admin payload', () => {
      const payload: AdminJwtPayload = {
        sub: 'admin-123',
        email: 'admin@example.com',
        name: 'Test Admin',
        sessionId: 'session-123',
        type: 'admin',
        roles: ['admin'],
        permissions: [],
      };

      expect(tokenService.isAdminPayload(payload)).toBe(true);
    });

    it('should return false for user payload', () => {
      const payload: UserJwtPayload = {
        sub: 'user-123',
        _id: 'user-123',
        type: 'user',
        tokenId: 'token-123',
      };

      expect(tokenService.isAdminPayload(payload)).toBe(false);
    });
  });

  describe('isUserPayload', () => {
    it('should return true for user payload', () => {
      const userTokenService = new TokenService({
        secret: mockSecret,
        authType: 'user',
      });

      const payload: UserJwtPayload = {
        sub: 'user-123',
        _id: 'user-123',
        tokenId: 'token-123',
        type: 'user',
      };

      expect(userTokenService.isUserPayload(payload)).toBe(true);
    });

    it('should return false for admin payload', () => {
      const userTokenService = new TokenService({
        secret: mockSecret,
        authType: 'user',
      });

      const payload: AdminJwtPayload = {
        sub: 'admin-123',
        email: 'admin@example.com',
        name: 'Test Admin',
        sessionId: 'session-123',
        type: 'admin',
        roles: ['admin'],
        permissions: [],
      };

      expect(userTokenService.isUserPayload(payload)).toBe(false);
    });
  });
});
