import { vi } from 'vitest';

// Mock Sentry
vi.mock('@sentry/node', () => ({
  init: vi.fn(),
  captureException: vi.fn(() => 'mock-event-id'),
  captureMessage: vi.fn(() => 'mock-event-id'),
  setUser: vi.fn(),
  setTags: vi.fn(),
  setExtra: vi.fn(),
  addBreadcrumb: vi.fn(),
  configureScope: vi.fn(),
  withScope: vi.fn(callback => {
    const mockScope = {
      setUser: vi.fn(),
      setTags: vi.fn(),
      setExtra: vi.fn(),
      addBreadcrumb: vi.fn(),
      setTransactionName: vi.fn(),
      setFingerprint: vi.fn(),
      setLevel: vi.fn(),
      clearBreadcrumbs: vi.fn(),
    };
    callback(mockScope);
    return 'mock-event-id';
  }),
  getCurrentScope: vi.fn(() => ({
    setUser: vi.fn(),
    setTags: vi.fn(),
    setExtra: vi.fn(),
    clearBreadcrumbs: vi.fn(),
  })),
  getCurrentHub: vi.fn(() => ({
    getClient: vi.fn(),
  })),
  getClient: vi.fn(),
  flush: vi.fn(() => Promise.resolve(true)),
  close: vi.fn(() => Promise.resolve(true)),
  startInactiveSpan: vi.fn(() => ({
    name: 'test-transaction',
    op: 'test',
    startTimestamp: Date.now(),
    tags: {},
    data: {},
    end: vi.fn(),
    setName: vi.fn(),
    setStatus: vi.fn(),
    setData: vi.fn(),
    setTag: vi.fn(),
  })),
  startSpan: vi.fn((options, callback) => {
    if (callback) {
      return callback();
    }
    return {};
  }),
  setupExpressErrorHandler: vi.fn(),
  getDefaultIntegrations: vi.fn(() => []),
  Integrations: {},
}));

// Mock @sentry/nestjs
vi.mock('@sentry/nestjs', () => ({
  nodeProfilingIntegration: vi.fn(() => ({})),
}));

// Reset all mocks before each test
beforeEach(() => {
  vi.clearAllMocks();
});
