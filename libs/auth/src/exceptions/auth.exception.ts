export class AuthException extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 401,
  ) {
    super(message);
    this.name = 'AuthException';
  }
}

export class UnauthorizedException extends AuthException {
  constructor(message = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 401);
  }
}

export class InvalidTokenException extends AuthException {
  constructor(message = 'Invalid authentication token') {
    super(message, 'INVALID_TOKEN', 401);
  }
}

export class MissingTokenException extends AuthException {
  constructor(message = 'Missing authentication token') {
    super(message, 'MISSING_TOKEN', 401);
  }
}

export class TokenExpiredException extends AuthException {
  constructor(message = 'Token has expired') {
    super(message, 'TOKEN_EXPIRED', 401);
  }
}

export class InvalidAuthConfigException extends AuthException {
  constructor(message = 'Invalid authentication configuration') {
    super(message, 'INVALID_CONFIG', 500);
  }
}

export const AUTH_ERROR_MESSAGES = {
  UNAUTHORIZED: 'Unauthorized',
  INVALID_TOKEN: 'Invalid authentication token',
  MISSING_TOKEN: 'Missing authentication token',
  TOKEN_EXPIRED: 'Token has expired',
  INVALID_CONFIG: 'Invalid authentication configuration',
  INVALID_AUTH_TYPE: 'Invalid authentication type',
  MISSING_SECRET: 'JWT secret is required',
} as const;
