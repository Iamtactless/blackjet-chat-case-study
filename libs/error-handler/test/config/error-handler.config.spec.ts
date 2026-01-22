import { describe, it, expect, beforeEach, vi } from 'vitest';

import {
  ErrorHandlerConfigBuilder,
  createConfigFromEnv,
  getDefaultConfig,
} from '../../src/config/error-handler.config';

describe('ErrorHandlerConfig', () => {
  const validDsn = 'https://test@sentry.io/123456';

  describe('ErrorHandlerConfigBuilder', () => {
    it('should create config with valid DSN', () => {
      const config = new ErrorHandlerConfigBuilder(validDsn).build();

      expect(config.dsn).toBe(validDsn);
      expect(config.environment).toBeDefined();
      expect(config.sampleRate).toBeDefined();
      expect(config.tracesSampleRate).toBeDefined();
    });

    it('should throw error for invalid DSN', () => {
      expect(() => new ErrorHandlerConfigBuilder('')).toThrow('Sentry DSN is required');
      expect(() => new ErrorHandlerConfigBuilder('invalid-dsn').build()).toThrow(
        'Invalid Sentry DSN format',
      );
    });

    it('should set environment correctly', () => {
      const config = new ErrorHandlerConfigBuilder(validDsn).withEnvironment('production').build();

      expect(config.environment).toBe('production');
      expect(config.sampleRate).toBe(0.9);
      expect(config.tracesSampleRate).toBe(0.1);
    });

    it('should set release version', () => {
      const config = new ErrorHandlerConfigBuilder(validDsn).withRelease('v1.0.0').build();

      expect(config.release).toBe('v1.0.0');
    });

    it('should validate sample rates', () => {
      const builder = new ErrorHandlerConfigBuilder(validDsn);

      expect(() => builder.withSampleRate(-0.1)).toThrow('Sample rate must be between 0 and 1');
      expect(() => builder.withSampleRate(1.1)).toThrow('Sample rate must be between 0 and 1');
      expect(() => builder.withTracesSampleRate(-0.1)).toThrow(
        'Traces sample rate must be between 0 and 1',
      );
      expect(() => builder.withTracesSampleRate(1.1)).toThrow(
        'Traces sample rate must be between 0 and 1',
      );
    });

    it('should add ignored errors', () => {
      const config = new ErrorHandlerConfigBuilder(validDsn)
        .withIgnoredErrors(['CustomError', /NetworkError/])
        .build();

      expect(config.ignoreErrors).toContain('CustomError');
      expect(config.ignoreErrors).toContainEqual(/NetworkError/);
    });

    it('should add ignored transactions', () => {
      const config = new ErrorHandlerConfigBuilder(validDsn)
        .withIgnoredTransactions(['/health', '/metrics'])
        .build();

      expect(config.ignoreTransactions).toContain('/health');
      expect(config.ignoreTransactions).toContain('/metrics');
    });

    it('should set initial tags', () => {
      const tags = { app: 'test', version: '1.0.0' };
      const config = new ErrorHandlerConfigBuilder(validDsn).withInitialTags(tags).build();

      expect(config.initialTags).toEqual(tags);
    });

    it('should configure security options', () => {
      const config = new ErrorHandlerConfigBuilder(validDsn)
        .withSecurity({
          enablePiiFiltering: false,
          maxDepth: 5,
        })
        .build();

      expect(config.security?.enablePiiFiltering).toBe(false);
      expect(config.security?.maxDepth).toBe(5);
    });

    it('should merge custom config', () => {
      const config = new ErrorHandlerConfigBuilder(validDsn)
        .withCustomConfig({
          debug: true,
          maxBreadcrumbs: 50,
        })
        .build();

      expect(config.debug).toBe(true);
      expect(config.maxBreadcrumbs).toBe(50);
    });
  });

  describe('createConfigFromEnv', () => {
    beforeEach(() => {
      vi.stubEnv('SENTRY_DSN', validDsn);
    });

    it('should create config from environment variables', () => {
      vi.stubEnv('SENTRY_ENVIRONMENT', 'staging');
      vi.stubEnv('SENTRY_RELEASE', 'v2.0.0');
      vi.stubEnv('SENTRY_SAMPLE_RATE', '0.8');
      vi.stubEnv('SENTRY_TRACES_SAMPLE_RATE', '0.2');
      vi.stubEnv('SENTRY_DEBUG', 'true');
      vi.stubEnv('SENTRY_SERVER_NAME', 'test-server');
      vi.stubEnv('SENTRY_MAX_BREADCRUMBS', '200');
      vi.stubEnv('SENTRY_TAG_app', 'test-app');
      vi.stubEnv('SENTRY_TAG_region', 'us-east-1');

      const config = createConfigFromEnv();

      expect(config.dsn).toBe(validDsn);
      expect(config.environment).toBe('staging');
      expect(config.release).toBe('v2.0.0');
      expect(config.sampleRate).toBe(0.8);
      expect(config.tracesSampleRate).toBe(0.2);
      expect(config.debug).toBe(true);
      expect(config.serverName).toBe('test-server');
      expect(config.maxBreadcrumbs).toBe(200);
      expect(config.initialTags).toEqual({
        app: 'test-app',
        region: 'us-east-1',
      });
    });

    it('should throw error if SENTRY_DSN is not set', () => {
      const originalDsn = process.env.SENTRY_DSN;
      try {
        vi.unstubAllEnvs();
        delete process.env.SENTRY_DSN;

        expect(() => createConfigFromEnv()).toThrow('SENTRY_DSN environment variable is required');
      } finally {
        // Always restore the original value
        if (originalDsn !== undefined) {
          process.env.SENTRY_DSN = originalDsn;
        }
      }
    });
  });

  describe('getDefaultConfig', () => {
    it('should return default configuration', () => {
      const config = getDefaultConfig(validDsn);

      expect(config.dsn).toBe(validDsn);
      expect(config.environment).toBeDefined();
      // In test environment, sample rate is 0
      expect(config.sampleRate).toBe(process.env.NODE_ENV === 'test' ? 0 : 1.0);
      expect(config.attachStacktrace).toBe(true);
      expect(config.enableTracing).toBe(true);
      expect(config.security?.enablePiiFiltering).toBe(true);
    });
  });
});
