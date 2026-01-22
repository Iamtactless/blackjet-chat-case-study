import type { Config } from 'jest';
import baseConfig from './jest.config';

// CI-specific Jest configuration
const ciConfig: Config = {
  ...baseConfig,
  // CI optimizations
  bail: 1, // Stop on first test failure
  ci: true, // Run in CI mode
  maxWorkers: 2, // Limit workers to prevent memory issues
  // Increase timeouts for CI
  testTimeout: 30000, // 30 seconds
  // Disable coverage by default in CI (run separately if needed)
  collectCoverage: false,
  // More verbose error output for debugging
  verbose: true,
  // Detect open handles that prevent Jest from exiting
  detectOpenHandles: true,
  // Force exit after tests complete
  forceExit: true,
};

export default ciConfig;