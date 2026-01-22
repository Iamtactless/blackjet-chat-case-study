import { MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { Permission } from '~/modules/chat/domain/constants/permission.constants';
import { AdminRoleRepository } from '~/modules/chat/infrastructure/repositories/admin-role.repository';
import { RoleFeatureAccessRepository } from '~/modules/chat/infrastructure/repositories/role-feature-access.repository';

export interface AdminPermission {
  featureId: string;
  permission: Permission;
}

@Injectable()
export class AdminPermissionService {
  private readonly logger = new Logger(AdminPermissionService.name);

  constructor(
    private readonly adminRoleRepository: AdminRoleRepository,
    private readonly roleFeatureAccessRepository: RoleFeatureAccessRepository,
  ) {}

  async getAdminPermissions(
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminPermission[]> {
    try {
      // Get admin roles
      const adminRoles = await this.adminRoleRepository.findByAdminId(
        adminId,
        tx,
      );

      if (!adminRoles || adminRoles.length === 0) {
        this.logger.debug('No roles found for admin', { adminId });
        return [];
      }

      const roleIds = adminRoles.map((ar) => ar.roleId);

      // Get permissions for all roles
      const roleFeatureAccess =
        await this.roleFeatureAccessRepository.findByRoleIds(roleIds, tx);

      // Combine permissions, keeping highest permission level for each feature
      const permissionMap = new Map<string, Permission>();

      for (const access of roleFeatureAccess) {
        const currentPermission = permissionMap.get(access.featureId);

        if (
          !currentPermission ||
          this.isHigherPermission(access.permission, currentPermission)
        ) {
          permissionMap.set(access.featureId, access.permission);
        }
      }

      const permissions: AdminPermission[] = Array.from(
        permissionMap.entries(),
      ).map(([featureId, permission]) => ({ featureId, permission }));

      this.logger.debug('Admin permissions loaded', {
        adminId,
        permissionCount: permissions.length,
      });

      return permissions;
    } catch (error) {
      this.logger.error('Failed to get admin permissions', {
        error,
        adminId,
      });
      throw error;
    }
  }

  async hasPermission(
    adminId: string,
    featureId: string,
    requiredPermission: 'read' | 'write',
  ): Promise<boolean> {
    try {
      const permissions = await this.getAdminPermissions(adminId);
      const featurePermission = permissions.find(
        (p) => p.featureId === featureId,
      );

      if (!featurePermission) {
        return false;
      }

      if (requiredPermission === 'read') {
        return (
          featurePermission.permission === 'read' ||
          featurePermission.permission === 'write'
        );
      }

      return featurePermission.permission === 'write';
    } catch (error) {
      this.logger.error('Failed to check admin permission', {
        error,
        adminId,
        featureId,
        requiredPermission,
      });
      return false;
    }
  }

  async hasChatSupervisionPermission(adminId: string): Promise<boolean> {
    return this.hasPermission(adminId, 'chat-supervision', 'write');
  }

  private isHigherPermission(
    permission1: Permission,
    permission2: Permission,
  ): boolean {
    const permissionLevels: Record<Permission, number> = {
      null: 0,
      read: 1,
      write: 2,
    };

    return permissionLevels[permission1] > permissionLevels[permission2];
  }
}
