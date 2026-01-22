# @blackjet/auth

A comprehensive authentication library supporting both NestJS and ExpressJS with JWT tokens, featuring multi-tenant authentication for admin and user types.

## Features

- ✅ Support for both NestJS and ExpressJS
- ✅ JWT token generation and verification
- ✅ **Multi-tenant authentication** (Admin and User)
- ✅ Separate JWT configurations per auth type
- ✅ Configurable token expiration
- ✅ Type-safe JWT payloads
- ✅ WebSocket authentication support
- ✅ Flexible guard implementation with role & permission checks
- ✅ Decorators for auth type enforcement

## Installation

```bash
pnpm add @blackjet/auth
```

## Usage

### Multi-Authentication (Recommended)

The library now supports multi-tenant authentication, allowing you to configure separate JWT secrets and settings for admin and user authentication.

#### NestJS Multi-Auth Setup

```typescript
import { Module } from '@nestjs/common';
import { MultiAuthModule } from '@blackjet/auth';

@Module({
  imports: [
    MultiAuthModule.forRoot({
      admin: {
        secret: process.env.ADMIN_JWT_SECRET,
        expiresIn: '8h',
        issuer: 'blackjet-admin',
      },
      user: {
        secret: process.env.USER_JWT_SECRET,
        expiresIn: '30d',
        issuer: 'blackjet-user',
      },
      default: 'user', // Default auth type when not specified
    }),
  ],
})
export class AppModule {}
```

#### Using Multi-Auth Guards

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { 
  MultiJwtAuthGuard, 
  AdminOnly, 
  UserOnly, 
  AdminOrUser,
  RequireAuth 
} from '@blackjet/auth';

@Controller('api')
@UseGuards(MultiJwtAuthGuard)
export class ApiController {
  
  @Get('admin/dashboard')
  @AdminOnly() // Only admins can access
  getAdminDashboard() {
    return { data: 'Admin only data' };
  }

  @Get('user/profile')
  @UserOnly() // Only users can access
  getUserProfile() {
    return { data: 'User only data' };
  }

  @Get('shared/info')
  @AdminOrUser() // Both admin and user can access
  getSharedInfo() {
    return { data: 'Shared data' };
  }

  @Get('restricted')
  @RequireAuth({
    authType: 'admin',
    roles: ['super-admin'],
    permissions: ['users:write'],
  })
  getRestrictedResource() {
    return { data: 'Highly restricted data' };
  }
}
```

#### WebSocket Multi-Auth

```typescript
import { 
  WebSocketGateway, 
  OnGatewayConnection, 
  UseGuards 
} from '@nestjs/websockets';
import { MultiWebSocketAuthGuard, AdminOnly } from '@blackjet/auth';

@WebSocketGateway({ namespace: '/admin' })
@UseGuards(MultiWebSocketAuthGuard)
@AdminOnly()
export class AdminGateway implements OnGatewayConnection {
  handleConnection(client: Socket) {
    // Only authenticated admins can connect
    console.log('Admin connected:', client.data.user);
  }
}
```

### Single Authentication (Legacy)

The original single-auth pattern is still supported for backward compatibility.

#### NestJS Single Auth

```typescript
import { Module } from '@nestjs/common';
import { AuthModule } from '@blackjet/auth';

@Module({
  imports: [
    AuthModule.forRoot({
      secret: process.env.JWT_SECRET,
      expiresIn: '1h',
      authType: 'admin', // or 'user'
    }),
  ],
})
export class AppModule {}
```

#### ExpressJS

```typescript
import express from 'express';
import { createAuthMiddleware } from '@blackjet/auth';

const app = express();

// For multi-auth in Express
const adminAuth = createAuthMiddleware({
  secret: process.env.ADMIN_JWT_SECRET,
  authType: 'admin',
});

const userAuth = createAuthMiddleware({
  secret: process.env.USER_JWT_SECRET,
  authType: 'user',
});

app.use('/admin', adminAuth);
app.use('/api', userAuth);
```

## JWT Payload Types

The library provides type-safe JWT payloads for both admin and user authentication:

### AdminJwtPayload
```typescript
interface AdminJwtPayload {
  sub: string;          // Subject (admin ID)
  type: 'admin';        // Auth type discriminator
  email: string;
  name: string;
  sessionId: string;
  roles: string[];
  permissions: {
    featureId: string;
    permission: string;
  }[];
  iat?: number;         // Issued at
  exp?: number;         // Expiration
  iss?: string;         // Issuer
  aud?: string;         // Audience
}
```

### UserJwtPayload
```typescript
interface UserJwtPayload {
  sub: string;          // Subject
  type: 'user';         // Auth type discriminator
  _id: string;          // User ID
  tokenId: string;
  email?: string;
  name?: string;
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}
```

## API Reference

### Multi-Auth Interfaces

- `MultiAuthConfig` - Configuration for multi-tenant authentication
- `BaseAuthConfig` - Base configuration for each auth type
- `AuthGuardOptions` - Options for guard behavior

### Multi-Auth Services

- `MultiAuthService` - Core multi-auth service
- `MultiTokenService` - Multi-tenant JWT token management

### Multi-Auth Guards

- `MultiJwtAuthGuard` - NestJS guard for HTTP requests with multi-auth
- `MultiWebSocketAuthGuard` - NestJS guard for WebSocket with multi-auth

### Decorators

- `@Public()` - Mark endpoint as publicly accessible
- `@AdminOnly()` - Restrict to admin authentication
- `@UserOnly()` - Restrict to user authentication
- `@AdminOrUser()` - Allow both admin and user
- `@RequireAuth(options)` - Custom auth requirements
- `@Roles(...roles)` - Require specific roles
- `@Permissions(...permissions)` - Require specific permissions

### Legacy (Single-Auth)

- `AuthModule` - Single-auth NestJS module
- `AuthService` - Single-auth service
- `TokenService` - Single-auth JWT management
- `JwtAuthGuard` - Single-auth HTTP guard
- `WebSocketAuthGuard` - Single-auth WebSocket guard

## Environment Variables

For multi-auth setup, use these environment variables:

```bash
# Admin Authentication
ADMIN_JWT_SECRET=your-admin-secret
ADMIN_JWT_EXPIRATION=8h

# User Authentication  
USER_JWT_SECRET=your-user-secret
USER_JWT_EXPIRATION=30d

# Fallback (optional)
JWT_SECRET=fallback-secret
```

## Migration Guide

To migrate from single-auth to multi-auth:

1. Replace `AuthModule` with `MultiAuthModule`
2. Update configuration to include both admin and user configs
3. Replace guards: `JwtAuthGuard` → `MultiJwtAuthGuard`
4. Add auth type decorators (`@AdminOnly()`, `@UserOnly()`, etc.)
5. Update JWT payload types to include `type` field

## Testing

```bash
pnpm test
```

## License

MIT