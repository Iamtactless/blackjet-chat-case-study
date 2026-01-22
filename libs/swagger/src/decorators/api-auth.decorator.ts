import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';

import { ApiErrorModel } from '../models';

import { ApiDocResponse } from './api-docs.decorator';

/**
 * Decorator that adds bearer token authentication to Swagger documentation
 * along with any additional decorators provided
 *
 * @param decorators Additional decorators to apply
 */
export function ApiAuth(
  ...decorators: Array<ClassDecorator | MethodDecorator | PropertyDecorator>
) {
  return applyDecorators(ApiBearerAuth('Authorization'), ...decorators);
}

/**
 * Common decorator for API authentication responses
 *
 * Provides a consistent way to document authentication-related endpoints
 *
 * @param okResponse Success response type
 * @param okDescription Success response description
 */
export function ApiAuthResponses<T extends Type<unknown>>(okResponse: T, okDescription: string) {
  return applyDecorators(
    ApiDocResponse(HttpStatus.OK, okResponse, okDescription),
    ApiDocResponse(
      HttpStatus.UNAUTHORIZED,
      ApiErrorModel,
      'Authentication failed or invalid token',
    ),
    ApiDocResponse(HttpStatus.BAD_REQUEST, ApiErrorModel, 'Invalid input parameters'),
  );
}
