/**
 * Base error class for the SDK
 */
export class PushNotificationException extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public details?: any,
  ) {
    super(message);
    this.name = 'PushNotificationError';
    Object.setPrototypeOf(this, PushNotificationException.prototype);
  }
}

/**
 * Validation error
 */
export class ValidationException extends PushNotificationException {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationException.prototype);
  }
}

/**
 * Firebase error
 */
export class FirebaseException extends PushNotificationException {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, details?: any) {
    super(message, 'FIREBASE_ERROR', 500, details);
    this.name = 'FirebaseError';
    Object.setPrototypeOf(this, FirebaseException.prototype);
  }
}

/**
 * Database error
 */
export class DatabaseException extends PushNotificationException {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, details?: any) {
    super(message, 'DATABASE_ERROR', 500, details);
    this.name = 'DatabaseError';
    Object.setPrototypeOf(this, DatabaseException.prototype);
  }
}

/**
 * Configuration error
 */
export class ConfigurationException extends PushNotificationException {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, details?: any) {
    super(message, 'CONFIGURATION_ERROR', 500, details);
    this.name = 'ConfigurationError';
    Object.setPrototypeOf(this, ConfigurationException.prototype);
  }
}

/**
 * Retry exhausted error
 */
export class RetryExhaustedException extends PushNotificationException {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, details?: any) {
    super(message, 'RETRY_EXHAUSTED', 500, details);
    this.name = 'RetryExhaustedError';
    Object.setPrototypeOf(this, RetryExhaustedException.prototype);
  }
}
