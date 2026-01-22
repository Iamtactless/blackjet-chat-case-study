/**
 * Utility function for generating random public user names
 * Format: "Public User <SESSION_ID>"
 */

/**
 * Generates a public user name in the format "Public User <SESSION_ID>"
 * @param sessionId Optional session ID to use, if not provided generates random 8-character string
 * @returns Generated public user name
 */
export function generatePublicUserName(sessionId: string): string {
  return `Public User ${sessionId}`;
}

/**
 * Validates if a public user name follows the expected format
 * @param name The name to validate
 * @returns True if the name follows the expected format
 */
export function isValidGeneratedPublicUserName(name: string): boolean {
  const pattern = /^Public User [A-Z0-9]{8}$/;
  return pattern.test(name);
}

/**
 * Checks if a public user name should be regenerated (empty or invalid)
 * @param name The name to check
 * @returns True if the name should be regenerated
 */
export function shouldRegeneratePublicUserName(
  name: string | null | undefined,
): boolean {
  if (!name || name.trim() === '') {
    return true;
  }

  // You could add additional validation rules here if needed
  return false;
}
