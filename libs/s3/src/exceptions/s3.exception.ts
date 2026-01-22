/**
 * Base S3 exception class
 */
export class S3Exception extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 500,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public readonly details?: Record<string, any>,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Thrown when a file is not found
 */
export class FileNotFoundException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(fileId: string, details?: Record<string, any>) {
    super(`File not found with ID: ${fileId}`, 'FILE_NOT_FOUND', 404, { fileId, ...details });
  }
}

/**
 * Thrown when a bucket configuration is missing
 */
export class BucketNotFoundException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(bucketKey: string, details?: Record<string, any>) {
    super(`Bucket configuration not found for key: ${bucketKey}`, 'BUCKET_NOT_FOUND', 400, {
      bucketKey,
      ...details,
    });
  }
}

/**
 * Thrown when file validation fails
 */
export class FileValidationException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(errors: string[], details?: Record<string, any>) {
    super(`File validation failed: ${errors.join(', ')}`, 'FILE_VALIDATION_FAILED', 400, {
      errors,
      ...details,
    });
  }
}

/**
 * Thrown when file size exceeds limit
 */
export class FileSizeExceededException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(actualSize: number, maxSize: number, details?: Record<string, any>) {
    super(
      `File size (${actualSize} bytes) exceeds maximum allowed size (${maxSize} bytes)`,
      'FILE_SIZE_EXCEEDED',
      400,
      { actualSize, maxSize, ...details },
    );
  }
}

/**
 * Thrown when file type is not allowed
 */
export class FileTypeNotAllowedException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(mimeType: string, allowedTypes: string[], details?: Record<string, any>) {
    super(
      `File type '${mimeType}' is not allowed. Allowed types: ${allowedTypes.join(', ')}`,
      'FILE_TYPE_NOT_ALLOWED',
      400,
      { mimeType, allowedTypes, ...details },
    );
  }
}

/**
 * Thrown when S3 operation fails
 */
export class S3OperationException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(operation: string, error: Error, details?: Record<string, any>) {
    super(`S3 operation '${operation}' failed: ${error.message}`, 'S3_OPERATION_FAILED', 500, {
      operation,
      originalError: error.message,
      ...details,
    });
  }
}

/**
 * Thrown when database operation fails
 */
export class DatabaseOperationException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(operation: string, error: Error, details?: Record<string, any>) {
    super(
      `Database operation '${operation}' failed: ${error.message}`,
      'DATABASE_OPERATION_FAILED',
      500,
      { operation, originalError: error.message, ...details },
    );
  }
}

/**
 * Thrown when required authentication is missing
 */
export class AuthenticationRequiredException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(details?: Record<string, any>) {
    super(
      'Either uploadedByUser or uploadedByAdmin must be provided',
      'AUTHENTICATION_REQUIRED',
      401,
      details,
    );
  }
}

/**
 * Thrown when there's a data inconsistency
 */
export class DataInconsistencyException extends S3Exception {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, details?: Record<string, any>) {
    super(`Data inconsistency detected: ${message}`, 'DATA_INCONSISTENCY', 500, details);
  }
}

/**
 * Type guard to check if an error is an S3Exception
 */
export function isS3Exception(error: unknown): error is S3Exception {
  return error instanceof S3Exception;
}

/**
 * Type guard to check if an error is a specific S3Exception
 */
export function isSpecificS3Exception<T extends S3Exception>(
  error: unknown,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ExceptionClass: new (...args: any[]) => T,
): error is T {
  return error instanceof ExceptionClass;
}
