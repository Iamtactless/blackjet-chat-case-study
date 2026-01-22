// Domain interfaces
export * from './domain/auth.interface';

// Application services - Single auth type (legacy)
export { AuthService } from './application/auth.service';
export { TokenService } from './application/token.service';

// Application services - Multi auth type (new)
export { MultiAuthService } from './application/multi-auth.service';
export { MultiTokenService } from './application/multi-token.service';

// Exceptions
export * from './exceptions/auth.exception';

// NestJS adapters - Single auth (legacy)
export { AuthModule } from './adapters/nestjs/auth.module';
export { JwtAuthGuard } from './adapters/nestjs/jwt-auth.guard';
export { WebSocketAuthGuard } from './adapters/nestjs/websocket-auth.guard';

// NestJS adapters - Multi auth (new)
export { MultiAuthModule } from './adapters/nestjs/multi-auth.module';
export { AuthRequired, MultiJwtAuthGuard } from './adapters/nestjs/multi-jwt-auth.guard';
export { MultiWebSocketAuthGuard } from './adapters/nestjs/multi-websocket-auth.guard';

// NestJS decorators
export {
  AdminOnly,
  AdminOrUser,
  Permissions,
  Public,
  PublicOnly,
  RequireAuth,
  Roles,
  UserOnly,
} from './adapters/nestjs/decorators';

// ExpressJS adapters
export type { AuthRequest } from './adapters/express/auth.middleware';
export {
  createAuthMiddleware,
  createOptionalAuthMiddleware,
} from './adapters/express/auth.middleware';
export type { AuthenticatedSocket } from './adapters/express/websocket.middleware';
export { createWebSocketAuthMiddleware } from './adapters/express/websocket.middleware';
