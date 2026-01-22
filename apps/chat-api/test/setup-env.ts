// Setup test environment variables for E2E tests
process.env.NODE_ENV = 'test';
process.env.PORT = '4000';

process.env.DB_USER = 'postgres';
process.env.DB_PASS = 'postgres';
process.env.DB_INTERNAL_DNS = 'localhost';
process.env.DB_PORT = '5432';
process.env.DB_DB = 'blackjet_test';

process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-purposes-only';
process.env.JWT_ACCESS_TOKEN_EXPIRATION = '15m';
process.env.JWT_REFRESH_TOKEN_EXPIRATION = '7d';
process.env.APP_NAME = 'chat-api-test';
