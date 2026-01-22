import { Logger } from '@blackjet/logger';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis, RedisOptions } from 'ioredis';

import { ConfigService } from '~/shared/config/config.service';

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private client: Redis;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    await this.connect();
    await this.flushdb();
    this.logger.info('CacheService initialized and cache cleared');
  }

  async onModuleDestroy() {
    await this.disconnect();
  }

  private async connect(): Promise<void> {
    try {
      const redisOptions: RedisOptions = {
        host: this.configService.get('REDIS_HOST'),
        port: this.configService.get('REDIS_PORT'),
        password: this.configService.get('REDIS_PASSWORD'),
        db: this.configService.get('REDIS_DB'),
      };

      // Add TLS configuration if enabled
      if (this.configService.get('REDIS_TLS_ENABLED') === 'true') {
        redisOptions.tls = {};

        if (
          this.configService.get('REDIS_TLS_REJECT_UNAUTHORIZED') === 'true'
        ) {
          redisOptions.tls.rejectUnauthorized = true;
        } else {
          redisOptions.tls.rejectUnauthorized = false;
        }

        const serverName = this.configService.get('REDIS_TLS_SERVERNAME');
        if (serverName) {
          redisOptions.tls.servername = serverName;
        }

        this.logger.info('TLS enabled for Redis connection');
      }

      this.client = new Redis(redisOptions);

      this.client.on('error', (err) => {
        this.logger.error('Redis client error', { error: err });
      });

      this.client.on('connect', () => {
        this.logger.info('Redis client connected');
      });

      this.client.on('ready', () => {
        this.logger.info('Redis client ready');
      });

      await Promise.resolve();
    } catch (error) {
      this.logger.error('Failed to connect to Redis', { error });
      throw error;
    }
  }

  private async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.logger.info('Redis client disconnected');
    }
  }

  // Main operations
  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.client.setex(key, ttl, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<number> {
    return this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  async expire(key: string, ttl: number): Promise<number> {
    return this.client.expire(key, ttl);
  }

  async ttl(key: string): Promise<number> {
    return this.client.ttl(key);
  }

  async smembers(key: string): Promise<string[]> {
    return this.client.smembers(key);
  }

  async sismember(key: string, member: string): Promise<boolean> {
    const result = await this.client.sismember(key, member);
    return result === 1;
  }

  async sadd(key: string, member: string): Promise<number> {
    return this.client.sadd(key, member);
  }

  async srem(key: string, member: string): Promise<number> {
    return this.client.srem(key, member);
  }

  async scard(key: string): Promise<number> {
    return this.client.scard(key);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.client.hgetall(key);
  }

  async hset(key: string, value: Record<string, unknown>): Promise<number> {
    return this.client.hset(key, value);
  }

  async lpush(key: string, value: string): Promise<number> {
    return this.client.lpush(key, value);
  }

  async ltrim(key: string, start: number, end: number): Promise<'OK'> {
    return this.client.ltrim(key, start, end);
  }

  async hincrby(
    key: string,
    field: string,
    increment: number,
  ): Promise<number> {
    return this.client.hincrby(key, field, increment);
  }

  // Utility methods
  async keys(pattern: string): Promise<string[]> {
    return this.client.keys(pattern);
  }

  async flushdb(): Promise<void> {
    await this.client.flushdb();
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  // JSON operations for storing objects
  async getJSON<T>(key: string): Promise<T | null> {
    const value = await this.client.get(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch (error) {
      this.logger.error('Failed to parse JSON from cache', { key, error });
      return null;
    }
  }

  async setJSON(key: string, value: unknown, ttl?: number): Promise<void> {
    const serialized = JSON.stringify(value);
    if (ttl) {
      await this.client.setex(key, ttl, serialized);
    } else {
      await this.client.set(key, serialized);
    }
  }

  // Get the raw client for advanced operations
  getClient(): Redis {
    return this.client;
  }
}
