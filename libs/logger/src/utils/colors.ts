/**
 * Modern, ESM-compatible color utility for terminal output
 * Provides type-safe color functions with zero dependencies on legacy packages
 */

/**
 * ANSI color codes for terminal styling
 */
const ANSI_CODES = {
  gray: '\x1b[90m',
  grey: '\x1b[90m', // Alias for gray
  red: '\x1b[91m',
  green: '\x1b[92m',
  yellow: '\x1b[93m',
  blue: '\x1b[94m',
  magenta: '\x1b[95m',
  cyan: '\x1b[96m',
  white: '\x1b[97m',
  reset: '\x1b[0m',
} as const;

/**
 * Color function type for consistent typing
 */
export type ColorFunction = (text: string) => string;

/**
 * Available color names
 */
export type ColorName = keyof typeof ANSI_CODES;

/**
 * Checks if colors are supported in the current environment
 * @returns true if colors should be applied
 */
function supportsColor(): boolean {
  // Disable colors in CI environments or when NO_COLOR is set
  if (process.env.NO_COLOR || process.env.CI) {
    return false;
  }

  // Check if stdout supports colors
  if (process.stdout && !process.stdout.isTTY) {
    return false;
  }

  // Check for color support flags
  if (process.env.FORCE_COLOR) {
    return true;
  }

  // Default to supporting colors in most terminal environments
  return process.stdout?.isTTY ?? true;
}

/**
 * Creates a color function for the specified color
 * @param colorCode ANSI color code
 * @returns Function that applies the color to text
 */
function createColorFunction(colorCode: string): ColorFunction {
  return (text: string): string => {
    if (!supportsColor()) {
      return text;
    }
    return `${colorCode}${text}${ANSI_CODES.reset}`;
  };
}

/**
 * Color utility object with type-safe color functions
 * Provides the same interface as the legacy colors package
 */
export const colors = {
  gray: createColorFunction(ANSI_CODES.gray),
  grey: createColorFunction(ANSI_CODES.grey), // Alias
  red: createColorFunction(ANSI_CODES.red),
  green: createColorFunction(ANSI_CODES.green),
  yellow: createColorFunction(ANSI_CODES.yellow),
  blue: createColorFunction(ANSI_CODES.blue),
  magenta: createColorFunction(ANSI_CODES.magenta),
  cyan: createColorFunction(ANSI_CODES.cyan),
  white: createColorFunction(ANSI_CODES.white),

  /**
   * Remove all ANSI color codes from a string
   * @param text Text that may contain ANSI codes
   * @returns Clean text without color codes
   */
  stripColors: (text: string): string => {
    // eslint-disable-next-line no-control-regex
    return text.replace(/\x1b\[[0-9;]*m/g, '');
  },

  /**
   * Check if the current environment supports colors
   * @returns true if colors are supported
   */
  supportsColor,
} as const;

/**
 * Default export for compatibility with existing usage patterns
 */
export default colors;
