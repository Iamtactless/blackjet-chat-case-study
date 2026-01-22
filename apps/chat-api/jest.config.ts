import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  setupFilesAfterEnv: ['<rootDir>/../jest.setup.ts'],
  transform: {
    '^.+\\.(t|j)s$': [
      'ts-jest',
      {
        // Disable type checking for faster test runs
        diagnostics: false,
      },
    ],
  },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  // Performance optimizations
  maxWorkers: process.env.CI ? '50%' : '75%',
  cache: true,
  cacheDirectory: '<rootDir>/../.jest-cache',
  // Bail on first test failure in CI
  bail: process.env.CI ? 1 : 0,
  // Reduce memory usage
  workerIdleMemoryLimit: '512MB',
  // Clear mocks automatically
  clearMocks: true,
  resetMocks: true,
  // Suppress console output during tests
  silent: true,
  // Faster test execution
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/.jest-cache/'],
  // Module name mapper for absolute imports with ~ prefix
  moduleNameMapper: {
    '^~/(.*)$': '<rootDir>/$1',
    '^~/modules/(.*)$': '<rootDir>/modules/$1',
    '^~/shared/(.*)$': '<rootDir>/shared/$1',
    '^~/config/(.*)$': '<rootDir>/config/$1',
    '^~/common/(.*)$': '<rootDir>/common/$1',
  },
};

export default config;
