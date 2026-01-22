/**
 * Optional dependency loader utilities
 */

import type { ZodValidationExceptionClass } from '../types';

/**
 * Cache for loaded optional dependencies
 */
const dependencyCache = new Map<string, unknown>();

/**
 * Load an optional dependency safely
 */
function loadOptionalDependency(packageName: string): unknown | null {
  // Check cache first
  if (dependencyCache.has(packageName)) {
    return dependencyCache.get(packageName) ?? null;
  }

  try {
    // Try to load the dependency
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const module = require(packageName);
    dependencyCache.set(packageName, module);
    return module;
  } catch {
    // Dependency not available, cache null result
    dependencyCache.set(packageName, null);
    return null;
  }
}

/**
 * Load ZodValidationException class from nestjs-zod if available
 */
export function loadZodValidationException(): ZodValidationExceptionClass | null {
  const nestjsZod = loadOptionalDependency('nestjs-zod');

  if (nestjsZod && typeof nestjsZod === 'object' && 'ZodValidationException' in nestjsZod) {
    const ZodValidationException = (nestjsZod as { ZodValidationException: unknown })
      .ZodValidationException;

    // Type check to ensure it's a constructor
    if (typeof ZodValidationException === 'function') {
      return ZodValidationException as ZodValidationExceptionClass;
    }
  }

  return null;
}

/**
 * Check if an exception is a ZodValidationException
 */
export function isZodValidationException(
  exception: unknown,
  ZodValidationExceptionClass: ZodValidationExceptionClass | null,
): exception is InstanceType<ZodValidationExceptionClass> {
  return ZodValidationExceptionClass !== null && exception instanceof ZodValidationExceptionClass;
}
