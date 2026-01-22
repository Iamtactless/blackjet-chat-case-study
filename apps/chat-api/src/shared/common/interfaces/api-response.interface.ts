/**
 * Standard API response format
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  error?: {
    code?: string;
    details?: unknown;
  };
  metadata?: {
    timestamp: string;
    [key: string]: unknown;
  };
}

export interface CreateSuccessResponseOptions<T> {
  data: T;
  message?: string;
  statusCode?: number;
  metadata?: {
    [key: string]: unknown;
  };
}

/**
 * Helper to create a successful API response
 */
export function createSuccessResponse<T>({
  data,
  message = 'Operation successful',
  statusCode = 200,
  metadata = {},
}: CreateSuccessResponseOptions<T>): ApiResponse<T> {
  return {
    success: true,
    statusCode,
    message,
    data,
    metadata: {
      timestamp: new Date().toISOString(),
      ...metadata,
    },
  };
}
