/**
 * Replaces empty strings with null in an object or array of objects.
 * Handles nested objects and arrays recursively.
 *
 * @param data - The data to sanitize (object, array, or primitive value)
 * @returns The sanitized data with empty strings replaced by null
 *
 * @example
 * ```ts
 * const obj = { name: 'John', email: '', age: 30, metadata: '' };
 * const result = sanitizeEmptyStrings(obj);
 * // result: { name: 'John', email: null, age: 30, metadata: null }
 * ```
 *
 * @example
 * ```ts
 * const arr = [
 *   { name: 'John', email: '' },
 *   { name: 'Jane', email: 'jane@example.com' }
 * ];
 * const result = sanitizeEmptyStrings(arr);
 * // result: [
 * //   { name: 'John', email: null },
 * //   { name: 'Jane', email: 'jane@example.com' }
 * // ]
 * ```
 */
export function sanitizeEmptyStrings<T>(data: T): T {
  // Handle null or undefined
  if (data === null || data === undefined) {
    return data;
  }

  // Handle empty string - convert to null
  if (data === '') {
    return null as T;
  }

  // Handle arrays
  if (Array.isArray(data)) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return data.map((item) => sanitizeEmptyStrings(item)) as T;
  }

  // Handle objects (including Date objects)
  if (typeof data === 'object') {
    // Don't transform Date objects
    if (data instanceof Date) {
      return data;
    }

    // Transform plain objects
    const result: Record<string, unknown> = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        result[key] = sanitizeEmptyStrings(data[key]);
      }
    }
    return result as T;
  }

  // Return primitives as-is
  return data;
}
