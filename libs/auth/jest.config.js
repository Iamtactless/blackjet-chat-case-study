module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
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
  // Setup files
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // Faster test execution
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/.jest-cache/'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/*.spec.ts',
    '!src/**/*.test.ts',
    '!src/**/index.ts',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};
