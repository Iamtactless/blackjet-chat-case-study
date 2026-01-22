import { eq, MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { AdminRole } from '~/modules/chat/domain/entities/admin-role.entity';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class AdminRoleRepository {
  private readonly logger = new Logger(AdminRoleRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findByAdminId(
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminRole[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const results = await db.query.adminRoles.findMany({
        where: eq(schema.adminRoles.adminId, adminId),
      });

      this.logger.debug('Found admin roles', {
        adminId,
        count: results.length,
      });

      return results.map((r) => AdminRole.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to find admin roles', {
        error,
        adminId,
      });
      throw error;
    }
  }

  async findByRoleId(roleId: string): Promise<AdminRole[]> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const results = await db.query.adminRoles.findMany({
        where: eq(schema.adminRoles.roleId, roleId),
      });

      this.logger.debug('Found admins with role', {
        roleId,
        count: results.length,
      });

      return results.map((r) => AdminRole.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to find admins by role', {
        error,
        roleId,
      });
      throw error;
    }
  }
}
