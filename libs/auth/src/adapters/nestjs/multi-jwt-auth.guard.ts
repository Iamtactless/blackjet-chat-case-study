import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { MultiAuthService } from '../../application/multi-auth.service';
import { AuthGuardOptions } from '../../domain/auth.interface';

import { AUTH_OPTIONS_KEY, IS_PUBLIC_KEY } from './decorators';

@Injectable()
export class MultiJwtAuthGuard implements CanActivate {
  constructor(
    private readonly authService: MultiAuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Get auth options from decorator
    const authOptions =
      this.reflector.getAllAndOverride<AuthGuardOptions>(AUTH_OPTIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) || {};

    const request = context.switchToHttp().getRequest();
    const token = this.authService.extractTokenFromHeader(request.headers.authorization);

    if (!token) {
      throw new UnauthorizedException('Missing authentication token');
    }

    try {
      // Authenticate with expected type if specified
      const expectedType = authOptions.authType === 'any' ? undefined : authOptions.authType;
      const user = await this.authService.authenticate(token, expectedType);

      // Validate auth type
      if (
        authOptions.authType &&
        authOptions.authType !== 'any' &&
        user.type !== authOptions.authType
      ) {
        throw new UnauthorizedException(
          `This endpoint requires ${authOptions.authType} authentication`,
        );
      }

      // Validate roles
      if (authOptions.roles && authOptions.roles.length > 0) {
        const hasRole = user.roles?.some(role => authOptions.roles!.includes(role));
        if (!hasRole) {
          throw new UnauthorizedException(
            `Insufficient role. Required roles: ${authOptions.roles.join(', ')}`,
          );
        }
      }

      // Validate permissions
      if (authOptions.permissions && authOptions.permissions.length > 0) {
        const hasPermission = user.permissions?.some(perm =>
          authOptions.permissions!.includes(`${perm.featureId}:${perm.permission}`),
        );
        if (!hasPermission) {
          throw new UnauthorizedException(
            `Insufficient permissions. Required: ${authOptions.permissions.join(', ')}`,
          );
        }
      }

      // Attach user to request
      request['user'] = user;

      if (user.sessionId) {
        request['sessionId'] = user.sessionId;
      }

      return true;
    } catch (error) {
      throw new UnauthorizedException(
        error instanceof Error ? error.message : 'Invalid authentication token',
      );
    }
  }
}

// Decorator to specify auth requirements
export const AuthRequired = (options?: AuthGuardOptions) =>
  SetMetadata(AUTH_OPTIONS_KEY, options || {});
