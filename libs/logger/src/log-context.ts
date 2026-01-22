import { AsyncLocalStorage } from 'async_hooks';

export const REQUEST_START_TIME_KEY = 'requestStartTime';
export const REQUEST_ID_KEY = 'requestId';
export const CONTAINER_ID_KEY = 'containerId';

// Create AsyncLocalStorage to store logging context across async calls
const asyncLocalStorage = new AsyncLocalStorage<Record<string, unknown>>();

/**
 * Begin a new logging scope for a request
 * @param requestId Unique identifier for the request
 * @param containerId Container or service identifier
 * @param customContext Additional context to include in logs
 * @param next Function to execute within the scope
 * @returns Result of the next function
 */
export function beginLogScope(
  requestId: string,
  containerId: string,
  customContext: Record<string, unknown> = {},
  next: () => unknown,
) {
  const map = {
    ...customContext,
    [REQUEST_ID_KEY]: requestId,
    [CONTAINER_ID_KEY]: containerId,
    [REQUEST_START_TIME_KEY]: Date.now(),
  };

  return asyncLocalStorage.run(map, next);
}

/**
 * Set a value in the current log context
 * @param key The key to set
 * @param context The value to set
 */
export function setLogContext(key: string, context: unknown): void {
  const store = asyncLocalStorage.getStore();

  if (store) {
    store[key] = context;
  }
}

/**
 * Get the current log context
 * @returns The current log context or an empty object if none exists
 */
export function getLogContext(): Record<string, unknown> {
  return asyncLocalStorage.getStore() ?? {};
}

/**
 * Clear a specific key from the current log context
 * @param key The key to clear
 */
export function clearLogContext(key: string): void {
  const store = asyncLocalStorage.getStore();

  if (store && key in store) {
    delete store[key];
  }
}

/**
 * Run a function with temporary context that will be cleaned up after execution
 * @param tempContext Temporary context to add during execution
 * @param fn Function to execute with the temporary context
 * @returns The result of the function
 */
export function withTemporaryContext<T>(tempContext: Record<string, unknown>, fn: () => T): T {
  const store = asyncLocalStorage.getStore();
  if (!store) {
    return fn();
  }

  const keysToRestore: string[] = [];
  const valuesToRestore: unknown[] = [];

  // Save existing values that we're going to override
  Object.keys(tempContext).forEach(key => {
    if (key in store) {
      keysToRestore.push(key);
      valuesToRestore.push(store[key]);
    }

    // Set temporary context
    store[key] = tempContext[key];
  });

  try {
    // Execute the function with the temporary context
    return fn();
  } finally {
    // Restore original values
    keysToRestore.forEach((key, index) => {
      store[key] = valuesToRestore[index];
    });

    // Remove keys that didn't exist before
    Object.keys(tempContext).forEach(key => {
      if (!keysToRestore.includes(key)) {
        delete store[key];
      }
    });
  }
}
