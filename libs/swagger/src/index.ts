/**
 * @blackjet/swagger - A reusable Swagger library for NestJS applications
 *
 * This library provides a consistent way to configure Swagger documentation
 * across multiple NestJS applications. It includes common models, decorators,
 * and configuration options.
 */

// eslint-disable-next-line simple-import-sort/exports
export * from './decorators';
export * from './models';
export * from './swagger-enhanced';
export * from './swagger.config';
export * from './dto-generator';

export * from '@nestjs/swagger';
