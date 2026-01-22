// Configuration interfaces
export interface BaseAuthConfig {
  secret: string;
  publicKey?: string;
  privateKey?: string;
  algorithm?: 'HS256' | 'RS256';
  expiresIn?: string;
  refreshExpiresIn?: string;
  issuer?: string;
  audience?: string;
}

export interface AuthConfig extends BaseAuthConfig {
  authType: 'admin' | 'user';
}

export interface MultiAuthConfig {
  admin?: BaseAuthConfig;
  user?: BaseAuthConfig;
  default?: 'admin' | 'user';
}

// JWT Payload interfaces
export interface BaseJwtPayload {
  sub: string;
  type: 'admin' | 'user';
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}

export interface AdminJwtPayload extends BaseJwtPayload {
  type: 'admin';
  email: string;
  name: string;
  sessionId: string;
  roles: string[];
  permissions: {
    featureId: string;
    permission: string;
  }[];
}

export interface UserJwtPayload extends BaseJwtPayload {
  type: 'user';
  _id: string;
  tokenId: string;
  email?: string;
  name?: string;
}

export type JwtPayload = AdminJwtPayload | UserJwtPayload;

// Auth result interfaces
export interface TokenPair {
  accessToken: string;
  refreshToken?: string;
  expiresAt: Date;
}

export type UserType = 'admin' | 'user' | 'public';

export interface AuthUser {
  id: string;
  type: UserType;
  email?: string;
  name?: string;
  tokenId?: string;
  sessionId?: string;
  roles?: string[];
  permissions?: Array<{
    featureId: string;
    permission: string;
  }>;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
  sessionId?: string;
}

// Service interfaces
export interface ITokenService {
  generateTokens(payload: Omit<JwtPayload, 'iat' | 'exp' | 'iss' | 'aud'>): Promise<TokenPair>;
  verifyToken(token: string, authType?: 'admin' | 'user'): Promise<JwtPayload>;
  generateRefreshToken?(): string;
  decodeToken(token: string): JwtPayload | null;
  isAdminPayload(payload: JwtPayload): payload is AdminJwtPayload;
  isUserPayload(payload: JwtPayload): payload is UserJwtPayload;
}

export interface IAuthService {
  authenticate(token: string, expectedType?: 'admin' | 'user'): Promise<AuthUser>;
  validateUser(payload: JwtPayload): Promise<boolean>;
  extractTokenFromHeader(authHeader?: string): string | undefined;
  getAuthType(token: string): 'admin' | 'user' | null;
}

// Guard options
export interface AuthGuardOptions {
  authType?: 'admin' | 'user' | 'public' | 'any';
  roles?: string[];
  permissions?: string[];
}
