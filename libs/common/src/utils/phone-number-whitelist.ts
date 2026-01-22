/**
 * Logger interface for phone number whitelist utility
 */
export interface IPhoneWhitelistLogger {
  warn(message: string, context?: unknown): void;
  error(message: string, context?: unknown): void;
}

/**
 * Normalizes a phone number by extracting only digits (for whitelist matching)
 */
export const normalizePhoneNumber = (phoneNumber: string): string => {
  return phoneNumber.replace(/\D/g, '');
};

/**
 * Checks if a phone number is whitelisted based on app variable configuration
 * @param phoneNumber - The phone number to check
 * @param whitelistValue - The whitelist value string (null/undefined if not configured)
 * @param logger - Logger instance for logging warnings and errors
 * @returns true if the phone number is whitelisted, false otherwise
 */
export const isPhoneNumberWhitelisted = (
  phoneNumber: string,
  whitelistValue: string | null | undefined,
  logger: IPhoneWhitelistLogger,
): boolean => {
  try {
    // If whitelist value is missing, default to false (disabled)
    if (!whitelistValue) {
      logger.warn(`Twilio whitelist variable not found or inactive. Message sending disabled.`);
      return false;
    }

    const trimmedValue = whitelistValue.trim();

    // Parse comma-separated whitelist
    const whitelistNumbers = trimmedValue
      .split(',')
      .map(num => normalizePhoneNumber(num.trim()))
      .filter(num => num.length > 0);

    // Normalize the candidate phone number
    const normalizedCandidate = normalizePhoneNumber(phoneNumber);

    // Check if normalized candidate matches any whitelisted number
    return whitelistNumbers.some(whitelisted => whitelisted === normalizedCandidate);
  } catch (error) {
    logger.error(`Error checking phone number whitelist for ${phoneNumber}`, {
      error,
    });
    // On error, default to false (disabled) for safety
    return false;
  }
};
