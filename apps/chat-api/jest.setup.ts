// Suppress console output during tests
const originalLog = console.log;
const originalWarn = console.warn;
const originalError = console.error;
const originalInfo = console.info;

// Disable all console methods by default
console.log = jest.fn();
console.warn = jest.fn();
console.error = jest.fn();
console.info = jest.fn();

// Optionally, if you want to see specific types of logs during debugging,
// you can conditionally enable them:
if (process.env.DEBUG_TESTS) {
  console.log = originalLog;
  console.warn = originalWarn;
  console.error = originalError;
  console.info = originalInfo;
}

// Or if you want to only suppress specific messages:
console.warn = (...args: any[]) => {
  const warningMessage = args[0]?.toString() || '';

  // Suppress the database library warning
  if (
    warningMessage.includes(
      'Database library is loading environment variables internally',
    )
  ) {
    return;
  }

  // Suppress watchman warning
  if (warningMessage.includes('watchman warning')) {
    return;
  }

  // Suppress ts-jest warnings
  if (warningMessage.includes('ts-jest[config]')) {
    return;
  }

  // Suppress Console Ninja logs
  if (warningMessage.includes('Console Ninja')) {
    return;
  }

  // Let other warnings through only if DEBUG_TESTS is set
  if (process.env.DEBUG_TESTS) {
    originalWarn.apply(console, args);
  }
};

// Suppress Console Ninja logs
console.log = (...args: any[]) => {
  const message = args[0]?.toString() || '';

  if (message.includes('Console Ninja')) {
    return;
  }

  // Only show logs if DEBUG_TESTS is set
  if (process.env.DEBUG_TESTS) {
    originalLog.apply(console, args);
  }
};

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.ADMIN_JWT_SECRET =
  process.env.ADMIN_JWT_SECRET || 'test-admin-secret';
process.env.USER_JWT_SECRET = process.env.USER_JWT_SECRET || 'test-user-secret';

process.env.DB_USER = 'test';
process.env.DB_PASS = 'test';
process.env.DB_INTERNAL_DNS = 'localhost';
process.env.DB_PORT = '5432';
process.env.DB_DB = 'test';

process.env.PDB_USER = 'test';
process.env.PDB_PASS = 'test';
process.env.PDB_INTERNAL_DNS = 'localhost';
process.env.PDB_PORT = '5432';
process.env.PDB_DB = 'test_payment';

process.env.REDIS_HOST = process.env.REDIS_HOST || 'localhost';
process.env.REDIS_PORT = process.env.REDIS_PORT || '6379';
process.env.REDIS_PASSWORD = process.env.REDIS_PASSWORD || '';
process.env.REDIS_DB = process.env.REDIS_DB || '0';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
