import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { eq } from '@blackjet/database';

import { AppVariable } from '../../domain/entities/app-variable.entity';

import { CacheService } from '~/shared/infrastructure/cache/cache.service';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class AppVariableRepository {
  private readonly CACHE_KEY = 'app_variable';
  private readonly CACHE_TTL = 3600; // 1 hour
  private readonly logger = new Logger(AppVariableRepository.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly cacheService: CacheService,
  ) {}

  async findByName(name: string): Promise<AppVariable | null> {
    try {
      const schema = this.db.schema;

      // Get from the cache first
      const cacheKey = `${this.CACHE_KEY}:${name}`;
      const cached = await this.cacheService.getJSON<AppVariable>(cacheKey);
      if (cached) {
        this.logger.debug('App variable found in cache', { name });
        return AppVariable.fromDb(cached);
      }

      const result = await this.db.mainDb.query.appVariables.findFirst({
        where: eq(schema.appVariables.name, name),
      });

      if (!result) {
        this.logger.debug('App variable not found', { name });
        return null;
      }

      // Store in cache
      await this.cacheService.setJSON(cacheKey, result, this.CACHE_TTL);

      return AppVariable.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to find app variable by name', { error, name });
      throw error;
    }
  }
}
