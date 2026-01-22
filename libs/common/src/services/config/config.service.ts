import * as fs from 'fs';
import * as path from 'path';

import { Logger } from '@blackjet/logger';
import * as dotenv from 'dotenv';
import { z } from 'zod';

export const CHAT_CONFIG = Symbol('CHAT_CONFIG');

export interface ConfigServiceOptions<T = unknown> {
  configSchema: z.Schema<T>;
  envFilePath?: string;
  alternativeEnvFiles?: string[];
  requiredVariables?: string[];
  serviceName?: string;
}

export class ConfigService<T = unknown> {
  private readonly configSchema: z.Schema<T>;
  private readonly config: T;
  private readonly logger: Logger;
  private readonly options: ConfigServiceOptions<T>;

  constructor(options: ConfigServiceOptions<T>) {
    this.options = {
      envFilePath: '.env',
      alternativeEnvFiles: [],
      requiredVariables: [],
      serviceName: 'ConfigService',
      ...options,
    };
    this.logger = new Logger(this.options.serviceName!);
    this.configSchema = options.configSchema;
    this.loadEnvFile();
    this.config = this.validateConfig();
  }

  /**
   * Get all configuration
   */
  getAll(): T {
    return this.config;
  }

  /**
   * Get a specific configuration value
   */
  get<K extends keyof T>(key: K): T[K] {
    return this.config[key];
  }

  /**
   * Load environment variables from .env file
   */
  private loadEnvFile(): void {
    const envFilePath = path.resolve(process.cwd(), this.options.envFilePath!);

    this.logger.debug(`Attempting to load .env file from: ${envFilePath}`);
    this.logger.debug(`Current working directory: ${process.cwd()}`);
    this.logger.debug(`__dirname: ${__dirname}`);

    try {
      if (fs.existsSync(envFilePath)) {
        this.logger.debug(`✅ .env file found at: ${envFilePath}`);

        // Get file stats for debugging
        const stats = fs.statSync(envFilePath);
        this.logger.debug(`File size: ${stats.size} bytes`);
        this.logger.debug(`File modified: ${stats.mtime.toISOString()}`);

        const envConfig = dotenv.parse(fs.readFileSync(envFilePath));

        // Debug: Log how many variables were found
        const envKeys = Object.keys(envConfig);
        this.logger.debug(`Found ${envKeys.length} environment variables in .env file`);
        this.logger.debug(`Environment variables found: ${envKeys.join(', ')}`);

        // Check for specific required variables if provided
        if (this.options.requiredVariables && this.options.requiredVariables.length > 0) {
          for (const requiredVar of this.options.requiredVariables) {
            if (envConfig[requiredVar]) {
              this.logger.debug(`✅ ${requiredVar} found in .env file`);
            } else {
              this.logger.warn(`❌ ${requiredVar} NOT found in .env file`);
            }
          }
        }

        let loadedCount = 0;
        for (const key in envConfig) {
          if (!process.env[key]) {
            process.env[key] = envConfig[key];
            loadedCount++;
            this.logger.debug(`Loaded environment variable: ${key}`);
          } else {
            this.logger.debug(`Environment variable ${key} already exists, skipping`);
          }
        }

        this.logger.debug(`✅ Loaded ${loadedCount} new environment variables from .env file`);
      } else {
        this.logger.warn(`❌ .env file NOT found at: ${envFilePath}`);

        // Check for alternative env files if provided
        if (this.options.alternativeEnvFiles && this.options.alternativeEnvFiles.length > 0) {
          this.logger.debug(`Looking for alternative env files...`);
          for (const envFile of this.options.alternativeEnvFiles) {
            const altPath = path.resolve(process.cwd(), envFile);
            if (fs.existsSync(altPath)) {
              this.logger.debug(`Found alternative env file: ${altPath}`);
              // Try to load the alternative file
              const altEnvConfig = dotenv.parse(fs.readFileSync(altPath));
              for (const key in altEnvConfig) {
                if (!process.env[key]) {
                  process.env[key] = altEnvConfig[key];
                }
              }
            }
          }
        }
      }

      // Final environment variable check for required variables
      if (this.options.requiredVariables && this.options.requiredVariables.length > 0) {
        this.logger.debug('Final environment variable check:');
        for (const requiredVar of this.options.requiredVariables) {
          const value = process.env[requiredVar];
          if (value) {
            this.logger.debug(`✅ ${requiredVar}: ${value.substring(0, 20)}...`);
          } else {
            this.logger.error(`❌ ${requiredVar}: undefined`);
          }
        }
      }
    } catch (error) {
      this.logger.error('Failed to load .env file', {
        error: (error as Error).message,
        envFilePath,
        stack: (error as Error).stack,
      });
    }
  }

  /**
   * Validate environment variables against schema
   */
  private validateConfig(): T {
    try {
      const config = this.configSchema.parse(process.env);
      this.logger.debug('✅ Environment validation successful');
      return config;
    } catch (error) {
      if (error instanceof z.ZodError) {
        this.logger.error('❌ Environment validation failed', {
          error: error.message,
          issues: error.issues,
        });
        throw new Error(`Configuration validation failed: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Check if running in production environment
   */
  isProduction(): boolean {
    const env = process.env.NODE_ENV;
    return env === 'production';
  }

  /**
   * Check if running in development environment
   */
  isDevelopment(): boolean {
    const env = process.env.NODE_ENV;
    return env === 'development' || !env;
  }

  /**
   * Check if running in test environment
   */
  isTest(): boolean {
    const env = process.env.NODE_ENV;
    return env === 'test';
  }
}
