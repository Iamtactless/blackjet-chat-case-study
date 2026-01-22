import {
  eq,
  inArray,
  isNull,
  MainDrizzleTransactionScope,
  MainSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { Admin } from '~/modules/chat/domain/entities/admin.entity';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

const { admins } = MainSchema;

@Injectable()
export class AdminRepository {
  private readonly logger = new Logger(AdminRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async exists(id: string): Promise<boolean> {
    try {
      const result = await this.db.mainDb.query.admins.findFirst({
        where: eq(admins.id, id),
        columns: { id: true },
      });

      return !!result;
    } catch (error) {
      this.logger.error('Failed to check if admin exists', { id, error });
      throw error;
    }
  }

  async findById(
    id: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Admin | null> {
    try {
      const db = tx ? tx : this.db.mainDb;
      const result = await db.query.admins.findFirst({
        where: eq(admins.id, id),
      });

      return result ? Admin.fromDb(result) : null;
    } catch (error) {
      this.logger.error('Failed to find admin by id', { id, error });
      throw error;
    }
  }

  async findByIds(
    ids: string[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<Admin[]> {
    if (ids.length === 0) {
      return [];
    }

    try {
      const db = tx ?? this.db.mainDb;
      const results = await db.query.admins.findMany({
        where: inArray(admins.id, ids),
      });

      return results.map((admin) => Admin.fromDb(admin));
    } catch (error) {
      this.logger.error('Failed to find admins by ids', { ids, error });
      throw error;
    }
  }

  async findByEmail(email: string): Promise<Admin | null> {
    try {
      const result = await this.db.mainDb.query.admins.findFirst({
        where: eq(admins.email, email),
      });

      return result ? Admin.fromDb(result) : null;
    } catch (error) {
      this.logger.error('Failed to find admin by email', { email, error });
      throw error;
    }
  }

  async findActive(): Promise<Admin[]> {
    try {
      const results = await this.db.mainDb.query.admins.findMany({
        where: isNull(admins.inactiveAt),
      });

      return results.map((admin) => Admin.fromDb(admin));
    } catch (error) {
      this.logger.error('Failed to find active admins', { error });
      throw error;
    }
  }

  async findAdminNamesByIds(adminIds: string[]): Promise<Map<string, string>> {
    if (adminIds.length === 0) {
      return new Map();
    }

    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const admins = await db
        .select({
          id: schema.admins.id,
          firstName: schema.admins.firstName,
          lastName: schema.admins.lastName,
        })
        .from(schema.admins)
        .where(inArray(schema.admins.id, adminIds));

      const namesMap = new Map<string, string>();

      for (const admin of admins) {
        const name =
          `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || 'Admin';
        namesMap.set(admin.id, name);
      }

      return namesMap;
    } catch (error) {
      this.logger.error('Failed to find admin names by IDs', {
        adminIds,
        error,
      });
      throw error;
    }
  }
}
