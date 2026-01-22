import { ApiProperty } from '@nestjs/swagger';

import { PaginationMetaModel } from './pagination.model';

/**
 * Standard API error details model (unified)
 */
export class ApiErrorModel {
  @ApiProperty({
    description: 'Error code',
    example: 'VALIDATION_ERROR',
    required: false,
  })
  code?: string;

  @ApiProperty({
    description: 'Additional error details',
    example: { field: 'email', reason: 'Invalid format' },
    required: false,
  })
  details?: unknown;
}

/**
 * Standard API metadata model
 */
export class ApiMetadataModel {
  @ApiProperty({
    description: 'Response timestamp',
    example: '2023-12-01T10:00:00Z',
    format: 'date-time',
  })
  timestamp!: string;

  @ApiProperty({
    description: 'Request path',
    example: '/api/v1/users',
    required: false,
  })
  path?: string;

  @ApiProperty({
    description: 'Pagination metadata (present only for paginated list responses)',
    type: PaginationMetaModel,
    required: false,
  })
  pagination?: PaginationMetaModel;

  // Index signature for additional metadata (not decorated)
  [key: string]: unknown;
}

/**
 * Base class for API response DTOs (non-generic)
 * Extend this class and override the data property with proper typing
 */
export class BaseResponseDto {
  @ApiProperty({
    description: 'Indicates if the operation was successful',
    example: true,
    default: true,
  })
  success!: boolean;

  @ApiProperty({
    description: 'HTTP status code of the response',
    example: 200,
    default: 200,
    minimum: 100,
    maximum: 599,
  })
  statusCode!: number;

  @ApiProperty({
    description: 'Message describing the result of the operation',
    example: 'Operation successful',
    default: 'Operation successful',
  })
  message!: string;

  @ApiProperty({
    description: 'Error details when success is false',
    type: ApiErrorModel,
    required: false,
  })
  error?: ApiErrorModel;

  @ApiProperty({
    description: 'Metadata about the response',
    type: ApiMetadataModel,
    required: false,
  })
  metadata?: ApiMetadataModel;
}

/**
 * Generic API response DTO
 */
export class ApiResponseDto<T = unknown> extends BaseResponseDto {
  @ApiProperty({ description: 'Response data', required: false })
  data?: T;
}

/**
 * Standard API response format (interface)
 */
export interface IApiResponse<T = unknown> {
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
    path?: string;
    pagination?: PaginationMetaModel;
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

export interface CreateErrorResponseOptions {
  message?: string;
  statusCode?: number;
  error?: {
    code?: string;
    details?: unknown;
  };
  metadata?: {
    [key: string]: unknown;
  };
}
