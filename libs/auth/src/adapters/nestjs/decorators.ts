import { SetMetadata } from '@nestjs/common';

import { AuthGuardOptions } from '../../domain/auth.interface';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

export const AUTH_OPTIONS_KEY = 'authOptions';

// New decorators for multi-auth support
export const AdminOnly = () =>
  SetMetadata(AUTH_OPTIONS_KEY, { authType: 'admin' } as AuthGuardOptions);

export const UserOnly = () =>
  SetMetadata(AUTH_OPTIONS_KEY, { authType: 'user' } as AuthGuardOptions);

export const PublicOnly = () =>
  SetMetadata(AUTH_OPTIONS_KEY, { authType: 'public' } as AuthGuardOptions);

export const AdminOrUser = () =>
  SetMetadata(AUTH_OPTIONS_KEY, { authType: 'any' } as AuthGuardOptions);

export const RequireAuth = (options: AuthGuardOptions) => SetMetadata(AUTH_OPTIONS_KEY, options);
