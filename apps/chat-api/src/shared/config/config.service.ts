import * as fs from 'fs';
import * as path from 'path';

import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import * as dotenv from 'dotenv';

import { AppConfig, configSchema } from '~/shared/config/config.schema';

@Injectable()
export class ConfigService {
  private readonly config: AppConfig;
  private readonly logger = new Logger('ConfigService');

  constructor() {
    this.loadEnvFile();
    this.config = this.validateConfig();
  }

  /**
   * Get all configuration
   */
  getAll(): AppConfig {
    return this.config;
  }

  /**
   * Get a specific configuration value
   */
  get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    return this.config[key];
  }

  /**
   * Load environment variables from .env file
   */
  private loadEnvFile(): void {
    const envFilePath = path.resolve(process.cwd(), '.env');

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
        this.logger.debug(
          `Found ${envKeys.length} environment variables in .env file`,
        );
        this.logger.debug(`Environment variables found: ${envKeys.join(', ')}`);

        let loadedCount = 0;
        for (const key in envConfig) {
          if (!process.env[key]) {
            process.env[key] = envConfig[key];
            loadedCount++;
            this.logger.debug(`Loaded environment variable: ${key}`);
          } else {
            this.logger.debug(
              `Environment variable ${key} already exists, skipping`,
            );
          }
        }

        this.logger.debug(
          `✅ Loaded ${loadedCount} new environment variables from .env file`,
        );
      } else {
        this.logger.warn(`❌ .env file NOT found at: ${envFilePath}`);

        // Check for alternative env files
        const possibleEnvFiles = [
          '.env',
          '.env.chat-api',
          '.env.local',
          '.env.production',
        ];
        this.logger.debug(`Looking for alternative env files...`);
        for (const envFile of possibleEnvFiles) {
          const altPath = path.resolve(process.cwd(), envFile);
          if (fs.existsSync(altPath)) {
            this.logger.debug(`Found alternative env file: ${altPath}`);
          }
        }
      }
    } catch (error) {
      this.logger.error('Failed to load .env file', {
        error: error.message,
        envFilePath,
        stack: error.stack,
      });
    }
  }

  /**
   * Validate environment variables against schema
   */
  private validateConfig(): AppConfig {
    try {
      const config = configSchema.parse(process.env);
      this.logger.debug('✅ Environment validation successful');
      return config;
    } catch (error) {
      this.logger.error('❌ Environment validation failed', {
        error: error.message,
        issues: error.issues || error,
      });
      throw new Error(`Configuration validation failed: ${error.message}`);
    }
  }
}
