import {
  and,
  eq,
  inArray,
  MainDrizzleTransactionScope,
  MainSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Inject, Injectable } from '@nestjs/common';

import { RoleFeatureAccess } from '~/modules/chat/domain/entities/role-feature-access.entity';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

const { roleFeatureAccess } = MainSchema;

@Injectable()
export class RoleFeatureAccessRepository {
  private readonly logger = new Logger(RoleFeatureAccessRepository.name);

  constructor(
    @Inject('DatabaseService')
    private readonly db: DatabaseService,
  ) {}

  async findByRoleId(roleId: string): Promise<RoleFeatureAccess[]> {
    try {
      const db = this.db.mainDb;
      const results = await db.query.roleFeatureAccess.findMany({
        where: eq(roleFeatureAccess.roleId, roleId),
      });

      this.logger.debug('Found role feature access records', {
        roleId,
        count: results.length,
      });

      return results.map((r) => RoleFeatureAccess.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to find role feature access', {
        error,
        roleId,
      });
      throw error;
    }
  }

  async findByRoleIds(
    roleIds: string[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<RoleFeatureAccess[]> {
    try {
      if (roleIds.length === 0) {
        return [];
      }

      const db = tx ?? this.db.mainDb;
      const results = await db.query.roleFeatureAccess.findMany({
        where: inArray(roleFeatureAccess.roleId, roleIds),
      });

      this.logger.debug(
        'Found role feature access records for multiple roles',
        {
          roleIds,
          count: results.length,
        },
      );

      return results.map((r) => RoleFeatureAccess.fromDb(r));
    } catch (error) {
      this.logger.error(
        'Failed to find role feature access for multiple roles',
        {
          error,
          roleIds,
        },
      );
      throw error;
    }
  }

  async findByFeatureId(featureId: string): Promise<RoleFeatureAccess[]> {
    try {
      const db = this.db.mainDb;
      const results = await db.query.roleFeatureAccess.findMany({
        where: eq(roleFeatureAccess.featureId, featureId),
      });

      this.logger.debug('Found roles with feature access', {
        featureId,
        count: results.length,
      });

      return results.map((r) => RoleFeatureAccess.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to find roles by feature', {
        error,
        featureId,
      });
      throw error;
    }
  }

  async findByRoleAndFeature(
    roleId: string,
    featureId: string,
  ): Promise<RoleFeatureAccess | null> {
    try {
      const db = this.db.mainDb;
      const result = await db.query.roleFeatureAccess.findFirst({
        where: and(
          eq(roleFeatureAccess.roleId, roleId),
          eq(roleFeatureAccess.featureId, featureId),
        ),
      });

      if (!result) {
        return null;
      }

      this.logger.debug('Found role feature access', {
        roleId,
        featureId,
        permission: result.permission,
      });

      return RoleFeatureAccess.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to find role feature access', {
        error,
        roleId,
        featureId,
      });
      throw error;
    }
  }
}
