import {
  and,
  count,
  eq,
  ilike,
  isNull,
  MainDrizzleTransactionScope,
  MainSchema,
  or,
  SQL,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { Admin } from '../entities';
import { DatabaseService } from '../services';

interface AdminListRequest {
  skip: number;
  limit: number;
  search?: string;
}

interface AdminListData {
  data: Admin[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IAdminRepository {
  findAll(params: AdminListRequest): Promise<AdminListData>;
  findById(id: string): Promise<Admin | null>;
  create(payload: MainSchema.NewAdmin, tx?: MainDrizzleTransactionScope): Promise<Admin>;
  update(id: string, payload: Partial<Admin>, tx?: MainDrizzleTransactionScope): Promise<Admin>;
  delete(id: string, tx?: MainDrizzleTransactionScope): Promise<void>;
}

@Injectable()
export class AdminRepository implements IAdminRepository {
  private readonly logger = new Logger(AdminRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findAll(params: AdminListRequest): Promise<AdminListData> {
    try {
      const { skip, limit, search } = params;
      const db = this.db.mainDb;
      const conditions: SQL<unknown>[] = [isNull(this.db.schema.admins.deletedAt)];

      if (search) {
        const searchCondition = or(
          ilike(this.db.schema.admins.email, `%${search}%`),
          ilike(this.db.schema.admins.firstName, `%${search}%`),
          ilike(this.db.schema.admins.lastName, `%${search}%`),
        ) as SQL<unknown>;
        conditions.push(searchCondition);
      }

      const where = and(...conditions);

      const [data, total] = await Promise.all([
        db?.query.admins.findMany({
          offset: skip,
          limit,
          where,
        }),
        db
          ?.select({ count: count() })
          .from(this.db.schema.admins)
          .where(where)
          .then(result => Number(result[0].count)),
      ]);

      const page = Math.floor(skip / limit) + 1;
      const totalPages = Math.ceil((total ?? 0) / limit);
      const result = data ? data.map(Admin.fromDb) : [];

      return {
        data: result,
        total: total ?? 0,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      this.logger.warn('Failed to find all admin', {
        params,
        error,
      });
      throw error;
    }
  }

  async findById(id: string): Promise<Admin | null> {
    try {
      const db = this.db.mainDb;
      const result = await db?.query.admins.findFirst({
        where: and(eq(this.db.schema.admins.id, id), isNull(this.db.schema.admins.deletedAt)),
      });

      if (!result) {
        this.logger.warn('Admin not found', { id });
        return null;
      }

      return result ? Admin.fromDb(result) : null;
    } catch (error) {
      this.logger.warn('Failed to find admin by id', {
        id,
        error,
      });
      throw error;
    }
  }

  async create(payload: MainSchema.NewAdmin, tx?: MainDrizzleTransactionScope): Promise<Admin> {
    try {
      const db = tx ?? this.db.mainDb;
      const [created] = await db!.insert(this.db.schema.admins).values(payload).returning();

      this.logger.info('Admin created', { id: created.id });

      return Admin.fromDb(created);
    } catch (error) {
      this.logger.warn('Failed to create admin', {
        payload,
        error,
      });
      throw error;
    }
  }

  async update(
    id: string,
    payload: Partial<Admin>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Admin> {
    try {
      const db = tx ?? this.db.mainDb;
      const [updated] = await db!
        .update(this.db.schema.admins)
        .set(payload)
        .where(eq(this.db.schema.admins.id, id))
        .returning();

      this.logger.info('Admin updated', { id });

      return Admin.fromDb(updated);
    } catch (error) {
      this.logger.warn('Failed to update admin', {
        id,
        payload,
        error,
      });
      throw error;
    }
  }

  async delete(id: string, tx?: MainDrizzleTransactionScope): Promise<void> {
    try {
      const db = tx ?? this.db.mainDb;
      await db!
        .update(this.db.schema.admins)
        .set({ deletedAt: new Date() })
        .where(eq(this.db.schema.admins.id, id));
      this.logger.info('Admin deleted', { id });
    } catch (error) {
      this.logger.warn('Failed to delete admin', {
        id,
        error,
      });
      throw error;
    }
  }
}
