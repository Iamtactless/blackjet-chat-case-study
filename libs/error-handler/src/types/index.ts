/**
 * Type definitions for error handler module
 */

import type { Request } from 'express';

/**
 * Zod error shape when nestjs-zod is available
 */
export interface ZodErrorShape {
  errors: Array<{
    path: (string | number)[];
    code: string;
    message: string;
    expected?: unknown;
    received?: unknown;
    minimum?: number;
    maximum?: number;
    type?: string;
    inclusive?: boolean;
    exact?: boolean;
    multipleOf?: number;
  }>;
}

/**
 * ZodValidationException interface when nestjs-zod is available
 */
export interface ZodValidationExceptionType {
  getZodError(): ZodErrorShape;
  message?: string;
  stack?: string;
  name: string;
}

/**
 * Type-safe wrapper for ZodValidationException class
 */
export type ZodValidationExceptionClass = new (...args: unknown[]) => ZodValidationExceptionType;

/**
 * Validation error detail structure
 */
export interface ValidationErrorDetail {
  message: string;
  field?: string;
  path?: (string | number)[];
  code?: string;
  expected?: unknown;
  received?: unknown;
  minimum?: number;
  maximum?: number;
  type?: string;
  index?: number;
  inclusive?: boolean;
  exact?: boolean;
  multipleOf?: number;
}

/**
 * API error response format
 */
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  data?: unknown;
  error?: {
    code?: string;
    details?: ValidationErrorDetail[] | Record<string, unknown>;
  };
  metadata?: {
    timestamp: string;
    path?: string;
    eventId?: string;
    [key: string]: unknown;
  };
}

/**
 * HTTP exception response shape
 */
export interface HttpExceptionResponse {
  message?: string | string[];
  error?: string;
  errors?: unknown;
  details?: unknown;
  statusCode?: number;
}

/**
 * Error extraction result
 */
export interface ErrorInfo {
  status: number;
  message: string;
  error: Error | unknown;
  code: string;
  details?: ValidationErrorDetail[] | Record<string, unknown>;
  data?: unknown;
}

/**
 * User information from request
 */
export interface RequestUser {
  id: string | number;
  email?: string;
  username?: string;
}

/**
 * Extended request with user information
 */
export interface RequestWithUser extends Request {
  user?: RequestUser;
}

/**
 * ArgumentsHost with handler and class methods
 */
export interface ArgumentsHostWithHandler {
  getHandler?: () => { name?: string } | unknown;
  getClass?: () => { name?: string } | unknown;
}

/**
 * Custom exception interface for exceptions with additional properties
 */
export interface CustomException extends Error {
  code?: string;
  statusCode?: number;
  details?: Record<string, unknown>;
  data?: unknown;
}

/**
 * Type guard for checking if value is an Error
 */
export function isError(value: unknown): value is Error {
  return value instanceof Error;
}

/**
 * Type guard for checking if error has custom properties
 */
export function isCustomException(error: Error): error is CustomException {
  const obj = error as unknown;
  if (!isObject(obj)) return false;

  return hasProperty(obj, 'code') || hasProperty(obj, 'statusCode') || hasProperty(obj, 'details');
}

/**
 * Type guard for checking if value is an object
 */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Type guard for checking if object has a property
 */
export function hasProperty<K extends string>(obj: unknown, key: K): obj is Record<K, unknown> {
  return isObject(obj) && key in obj;
}

/**
 * Type guard for checking if value is a string
 */
export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

/**
 * Type guard for checking if value is a number
 */
export function isNumber(value: unknown): value is number {
  return typeof value === 'number';
}

/**
 * Type guard for checking if value is an array
 */
export function isArray<T = unknown>(value: unknown): value is T[] {
  return Array.isArray(value);
}

/**
 * Safe property access helper
 */
export function getProperty<T>(obj: unknown, key: string): T | undefined {
  if (hasProperty(obj, key)) {
    return obj[key] as T;
  }
  return undefined;
}
