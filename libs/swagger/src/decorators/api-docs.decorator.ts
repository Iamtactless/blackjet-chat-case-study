import { HttpStatus, Type, applyDecorators } from '@nestjs/common';
import { ApiBody, ApiExtraModels, ApiOperation, ApiResponse, getSchemaPath } from '@nestjs/swagger';

/**
 * Decorator for documenting API operations with proper metadata
 * Provides a consistent way to document endpoints
 *
 * @param summary Short summary of what the endpoint does
 * @param description Detailed description of the endpoint functionality
 */
export function ApiDocOperation(summary: string, description?: string) {
  return ApiOperation({
    summary,
    description: description || summary,
  });
}

/**
 * Decorator for standard API response documentation
 *
 * @param statusCode HTTP status code of the response
 * @param type Response data type
 * @param description Description of the response
 */
export function ApiDocResponse<T extends Type<unknown>>(
  statusCode: HttpStatus,
  type?: T,
  description?: string,
) {
  return applyDecorators(
    ...(type
      ? [
          ApiExtraModels(type),
          ApiResponse({
            status: statusCode,
            description: description || HttpStatus[statusCode],
            schema: {
              $ref: getSchemaPath(type),
            },
          }),
        ]
      : [
          ApiResponse({
            status: statusCode,
            description: description || HttpStatus[statusCode],
          }),
        ]),
  );
}

/**
 * Decorator for paginated response documentation
 *
 * @param type Response data type
 * @param description Description of the response
 */
export function ApiPaginatedResponse<T extends Type<unknown>>(
  type: T,
  description = 'Paginated results',
) {
  return applyDecorators(
    ApiExtraModels(type),
    ApiResponse({
      status: HttpStatus.OK,
      description,
      schema: {
        properties: {
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(type) },
          },
          metadata: {
            type: 'object',
            properties: {
              totalItems: { type: 'number' },
              itemCount: { type: 'number' },
              itemsPerPage: { type: 'number' },
              totalPages: { type: 'number' },
              currentPage: { type: 'number' },
            },
          },
        },
      },
    }),
  );
}

/**
 * Decorator for request body documentation
 *
 * @param type Request body data type
 * @param description Description of the request body
 */
export function ApiDocBody<T extends Type<unknown>>(type: T, description = 'Request body') {
  return applyDecorators(
    ApiExtraModels(type),
    ApiBody({
      type,
      description,
      required: true,
      schema: {
        allOf: [{ $ref: getSchemaPath(type) }],
      },
    }),
  );
}
