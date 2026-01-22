import { Type } from '@nestjs/common';
import { ApiExtraModels } from '@nestjs/swagger';

import {
  ApiDocBody,
  ApiDocOperation,
  ApiDocResponse,
  ApiPaginatedResponse,
} from './decorators/api-docs.decorator';
import { ApiErrorModel, ApiMetadataModel, BaseResponseDto, PaginationMetaModel } from './models';

/**
 * Set up global extra models for Swagger documentation
 * This should be used in the main module of the application
 *
 * @param additionalModels Optional array of additional models to register
 */
export function setupSwaggerModels(...additionalModels: Type<unknown>[]) {
  const defaultModels = [ApiErrorModel, PaginationMetaModel, BaseResponseDto, ApiMetadataModel];
  return ApiExtraModels(...defaultModels, ...additionalModels);
}

/**
 * Create a class decorator that extracts all Swagger models used in the controller
 * This is a convenience method to avoid having to manually add ApiExtraModels for each model
 *
 * @param models Array of model types to be registered with Swagger
 */
export function ApiModels(...models: Type<unknown>[]) {
  return ApiExtraModels(...models);
}

export { ApiDocBody, ApiDocOperation, ApiDocResponse, ApiPaginatedResponse };
