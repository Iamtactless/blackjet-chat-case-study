// Mock @blackjet/logger for all tests
jest.mock('@blackjet/logger', () => {
  return {
    Logger: class MockLogger {
      constructor(name?: string) {
        // Store the name if needed for debugging
      }
      log = jest.fn();
      error = jest.fn((message, context) => {
        // Log the actual error to help debug
        if (context?.error) {
          console.error('Actual error in logger:', context.error);
        }
      });
      warn = jest.fn();
      debug = jest.fn();
      info = jest.fn();
    },
  };
});