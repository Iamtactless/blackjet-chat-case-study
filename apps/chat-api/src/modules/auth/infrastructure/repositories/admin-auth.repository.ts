import {
  eq,
  MainDrizzleTransactionScope,
  MainSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  AdminWithCredentials,
  IAdminAuthRepository,
} from '~/modules/auth/domain/interfaces/admin-auth-repository.interface';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

const { admins, adminRoles } = MainSchema;

@Injectable()
export class AdminAuthRepository implements IAdminAuthRepository {
  private readonly logger = new Logger(AdminAuthRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findByEmailWithCredentials(
    email: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminWithCredentials | null> {
    try {
      const db = tx ?? this.db.mainDb;

      // Find admin with credentials
      const admin = await db.query.admins.findFirst({
        where: eq(admins.email, email),
      });

      if (!admin) {
        return null;
      }

      // Find admin roles
      const adminRolesResult = await db.query.adminRoles.findMany({
        where: eq(adminRoles.adminId, admin.id),
      });

      const roleIds = adminRolesResult.map((ar) => ar.roleId);

      // Find permissions for all roles
      let permissions: Array<{ featureId: string; permission: string }> = [];
      if (roleIds.length > 0) {
        const featureAccessResults = await db.query.roleFeatureAccess.findMany({
          where: (rfa, { inArray }) => inArray(rfa.roleId, roleIds),
        });

        // Deduplicate permissions by featureId, keeping highest permission level
        const permissionMap = new Map<string, string>();
        for (const fa of featureAccessResults) {
          const existing = permissionMap.get(fa.featureId);
          // 'write' permission overrides 'read'
          if (!existing || fa.permission === 'write') {
            permissionMap.set(fa.featureId, fa.permission);
          }
        }

        permissions = Array.from(permissionMap.entries()).map(
          ([featureId, permission]) => ({
            featureId,
            permission,
          }),
        );
      }

      return {
        id: admin.id,
        email: admin.email,
        password: admin.password,
        firstName: admin.firstName,
        lastName: admin.lastName,
        phone: admin.phone,
        countryCode: admin.countryCode,
        inactiveAt: admin.inactiveAt,
        failedAttempts: admin.failedAttempts,
        lockoutUntil: admin.lockoutUntil,
        createdAt: admin.createdAt,
        updatedAt: admin.updatedAt,
        roles: roleIds,
        permissions,
      };
    } catch (error) {
      this.logger.error('Failed to find admin by email with credentials', {
        email,
        error,
      });
      throw error;
    }
  }

  async updateFailedAttempts(
    adminId: string,
    failedAttempts: number,
    lockoutUntil: Date | null,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const db = tx ?? this.db.mainDb;

      await db
        .update(admins)
        .set({
          failedAttempts,
          lockoutUntil,
          updatedAt: new Date(),
        })
        .where(eq(admins.id, adminId));

      this.logger.debug('Updated failed login attempts', {
        adminId,
        failedAttempts,
        lockoutUntil,
      });
    } catch (error) {
      this.logger.error('Failed to update failed attempts', {
        adminId,
        error,
      });
      throw error;
    }
  }

  async resetFailedAttempts(
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const db = tx ?? this.db.mainDb;

      await db
        .update(admins)
        .set({
          failedAttempts: 0,
          lockoutUntil: null,
          updatedAt: new Date(),
        })
        .where(eq(admins.id, adminId));

      this.logger.debug('Reset failed login attempts', { adminId });
    } catch (error) {
      this.logger.error('Failed to reset failed attempts', {
        adminId,
        error,
      });
      throw error;
    }
  }
}
