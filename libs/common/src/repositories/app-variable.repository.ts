import { and, eq, ilike, MainDrizzleTransactionScope, MainSchema, SQL } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { generateUUID } from '@blackjet/uuid';
import { Injectable } from '@nestjs/common';

import { AppVariable } from '../entities';
import { RepositoryException } from '../errors/repository.error';
import { DatabaseService } from '../services';

export interface IAppVariableRepository {
  findAll(
    filters?: { name?: string; category?: string },
    tx?: MainDrizzleTransactionScope,
  ): Promise<AppVariable[]>;
  findByName(name: string, tx?: MainDrizzleTransactionScope): Promise<AppVariable | null>;
  findById(id: string, tx?: MainDrizzleTransactionScope): Promise<AppVariable | null>;
  create(
    appVariable: Omit<MainSchema.NewAppVariable, 'id' | 'createdAt' | 'modifiedAt'>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AppVariable>;
  update(
    id: string,
    updates: Partial<Omit<AppVariable, 'id' | 'createdAt' | 'modifiedAt'>>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AppVariable>;
}

const { appVariables } = MainSchema;

@Injectable()
export class AppVariableRepository implements IAppVariableRepository {
  private readonly logger = new Logger(AppVariableRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findAll(
    filters?: { name?: string; category?: string },
    tx?: MainDrizzleTransactionScope,
  ): Promise<AppVariable[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const conditions: SQL<unknown>[] = [];

      if (filters?.name) {
        conditions.push(ilike(appVariables.name, `%${filters.name}%`));
      }

      if (filters?.category) {
        conditions.push(ilike(appVariables.category, `%${filters.category}%`));
      }

      conditions.push(eq(appVariables.unlisted, false));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const results = await db?.query.appVariables.findMany({
        where: whereClause,
        orderBy: (appVariables, { asc }) => [asc(appVariables.name)],
      });

      if (!results) {
        this.logger.warn('No app variables found with the given filters');
        return [];
      }

      return results.map(r => AppVariable.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to find all app variables', { error, filters });
      throw error;
    }
  }

  async findByName(name: string, tx?: MainDrizzleTransactionScope): Promise<AppVariable | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const appVariable = await db?.query.appVariables.findFirst({
        where: eq(appVariables.name, name),
      });

      if (!appVariable) {
        this.logger.warn(`No app variable found with name ${name}`);
        return null;
      }

      return AppVariable.fromDb(appVariable);
    } catch (error) {
      this.logger.error(`Failed to find app variable by name ${name}`, { error });
      throw error;
    }
  }

  async findById(id: string, tx?: MainDrizzleTransactionScope): Promise<AppVariable | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const appVariable = await db?.query.appVariables.findFirst({
        where: eq(appVariables.id, id),
      });

      if (!appVariable) {
        this.logger.warn(`No app variable found with id ${id}`);
        return null;
      }

      return AppVariable.fromDb(appVariable);
    } catch (error) {
      this.logger.error(`Failed to find app variable by id ${id}`, { error });
      throw error;
    }
  }

  async create(
    appVariable: Omit<MainSchema.NewAppVariable, 'id' | 'createdAt' | 'modifiedAt'>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AppVariable> {
    try {
      const db = tx ?? this.db.mainDb;
      const newAppVariable: MainSchema.NewAppVariable = {
        id: generateUUID(),
        ...appVariable,
        createdAt: new Date(),
        modifiedAt: new Date(),
      };

      const results = await db?.insert(appVariables).values(newAppVariable).returning();

      if (!results || results.length === 0) {
        this.logger.warn('Failed to create app variable');
        throw new RepositoryException('App variable creation failed', { payload: appVariable });
      }

      const createdAppVariable = AppVariable.fromDb(results[0]);
      this.logger.info(`Created app variable with id ${createdAppVariable.id}`);
      return createdAppVariable;
    } catch (error) {
      this.logger.error('Failed to create app variable', { error });
      throw error;
    }
  }

  async update(
    id: string,
    updates: Partial<Omit<AppVariable, 'id' | 'createdAt' | 'modifiedAt'>>,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AppVariable> {
    try {
      const db = tx ?? this.db.mainDb;
      const updatedData = {
        ...updates,
        modifiedAt: new Date(),
      };

      const results = await db
        ?.update(appVariables)
        .set(updatedData)
        .where(eq(appVariables.id, id))
        .returning();

      if (!results || results.length === 0) {
        this.logger.warn(`Failed to update app variable with id ${id}`);
        throw new RepositoryException('App variable update failed', { payload: updates, id });
      }

      const updatedAppVariable = AppVariable.fromDb(results[0]);
      this.logger.info(`Updated app variable with id ${id}`);
      return updatedAppVariable;
    } catch (error) {
      this.logger.error(`Failed to update app variable with id ${id}`, { error });
      throw error;
    }
  }
}
