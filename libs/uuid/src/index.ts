/**
 * UUID v7 implementation
 *
 * UUID v7 is a time-ordered UUID that encodes a Unix timestamp in milliseconds
 * in the most significant 48 bits and replaces the remaining 74 bits with random
 * data to provide collision resistance.
 *
 * Format: xxxxxxxx-xxxx-7xxx-yxxx-xxxxxxxxxxxx
 * - x: random bits
 * - 7: version (UUID v7)
 * - y: variant bits (10xx)
 */

// Secure random number generator
const getRandomValues =
  typeof crypto !== 'undefined' && crypto.getRandomValues
    ? (array: Uint8Array) => crypto.getRandomValues(array)
    : (array: Uint8Array) => {
        // Fallback for environments without crypto.getRandomValues
        for (let i = 0; i < array.length; i++) {
          array[i] = Math.floor(Math.random() * 256);
        }
        return array;
      };

/**
 * Generate a UUID v7 string
 *
 * @returns A UUID v7 string in the format xxxxxxxx-xxxx-7xxx-yxxx-xxxxxxxxxxxx
 *
 * @example
 * ```typescript
 * import { uuidv7 } from '@ayungavis/uuid';
 *
 * const id = uuidv7();
 * console.log(id); // e.g., "018f1c7c-6b7a-7b4c-8e3f-1a2b3c4d5e6f"
 * ```
 */
export function uuidv7(): string {
  const buffer = new Uint8Array(16);

  // Get random values for the entire buffer
  getRandomValues(buffer);

  // Get current Unix timestamp in milliseconds (48 bits)
  const timestamp = Date.now();

  // Set timestamp in the first 6 bytes (48 bits)
  // Use division and modulo instead of bit shifts for values > 32 bits
  buffer[0] = Math.floor(timestamp / 2 ** 40) & 0xff;
  buffer[1] = Math.floor(timestamp / 2 ** 32) & 0xff;
  buffer[2] = Math.floor(timestamp / 2 ** 24) & 0xff;
  buffer[3] = Math.floor(timestamp / 2 ** 16) & 0xff;
  buffer[4] = Math.floor(timestamp / 2 ** 8) & 0xff;
  buffer[5] = timestamp & 0xff;

  // Set version to 7 in the 7th byte (bits 12-15)
  buffer[6] = (buffer[6] & 0x0f) | 0x70;

  // Set variant to RFC 4122 in the 9th byte (bits 6-7)
  buffer[8] = (buffer[8] & 0x3f) | 0x80;

  // Convert buffer to UUID string
  const hex = Array.from(buffer, byte => byte.toString(16).padStart(2, '0')).join('');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

/**
 * Validate if a string is a valid UUID v7
 *
 * @param uuid The string to validate
 * @returns True if the string is a valid UUID v7, false otherwise
 *
 * @example
 * ```typescript
 * import { uuidv7, isValidUUIDv7 } from '@ayungavis/uuid';
 *
 * const id = uuidv7();
 * console.log(isValidUUIDv7(id)); // true
 * console.log(isValidUUIDv7('invalid-uuid')); // false
 * ```
 */
export function isValidUUIDv7(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Extract the timestamp from a UUID v7
 *
 * @param uuid The UUID v7 string
 * @returns The Unix timestamp in milliseconds, or null if invalid
 *
 * @example
 * ```typescript
 * import { uuidv7, getTimestamp } from '@ayungavis/uuid';
 *
 * const id = uuidv7();
 * const timestamp = getTimestamp(id);
 * console.log(new Date(timestamp)); // Current time
 * ```
 */
export function getTimestamp(uuid: string): number | null {
  if (!isValidUUIDv7(uuid)) {
    return null;
  }

  const hex = uuid.replace(/-/g, '');
  // Extract first 48 bits (12 hex chars) - the timestamp is stored in the first 6 bytes
  const timestampHex = hex.slice(0, 12);

  // Parse as a number using multiplication to avoid bitwise operation limitations
  // JavaScript bitwise ops only work with 32-bit integers, so we need to use math
  const bytes = new Uint8Array(6);
  for (let i = 0; i < 6; i++) {
    bytes[i] = Number.parseInt(timestampHex.slice(i * 2, i * 2 + 2), 16);
  }

  // Reconstruct timestamp using multiplication instead of bit shifts
  const timestamp =
    bytes[0] * 2 ** 40 +
    bytes[1] * 2 ** 32 +
    bytes[2] * 2 ** 24 +
    bytes[3] * 2 ** 16 +
    bytes[4] * 2 ** 8 +
    bytes[5];

  return timestamp;
}

/** * Generate a UUID v7 (alias for uuidv7)
 *
 * @returns A UUID v7 string
 *
 * @example
 * ```typescript
 * import { generateUUID } from '@ayungavis/uuid';
 *
 * const id = generateUUID();
 * console.log(id); // e.g., "018f1c7c-6b7a-7b4c-8e3f-1a2b3c4d5e6f"
 * ```
 */
export function generateUUID(): string {
  return uuidv7();
}

/**
 * Default export containing all functions
 */
export default {
  uuidv7,
  isValidUUIDv7,
  getTimestamp,
  generateUUID,
};

/**
 * Named exports for tree-shaking
 */
export * from './index';
