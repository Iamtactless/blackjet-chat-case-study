import colors from '../colors';

describe('Colors Utility', () => {
  const originalEnv = process.env;
  const originalStdout = process.stdout;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
    process.stdout = originalStdout;
  });

  describe('color functions', () => {
    it('should apply gray color correctly', () => {
      const result = colors.gray('test message');
      expect(result).toContain('test message');
      // Check for ANSI gray code
      if (process.stdout?.isTTY) {
        expect(result).toMatch(/^\x1b\[90m.*\x1b\[0m$/);
      }
    });

    it('should support grey alias', () => {
      const grayResult = colors.gray('test');
      const greyResult = colors.grey('test');
      expect(grayResult).toBe(greyResult);
    });

    it('should apply all color functions', () => {
      const testText = 'hello world';

      expect(colors.red(testText)).toContain(testText);
      expect(colors.green(testText)).toContain(testText);
      expect(colors.yellow(testText)).toContain(testText);
      expect(colors.blue(testText)).toContain(testText);
      expect(colors.magenta(testText)).toContain(testText);
      expect(colors.cyan(testText)).toContain(testText);
      expect(colors.white(testText)).toContain(testText);
    });

    it('should handle empty strings', () => {
      expect(colors.gray('')).toBe('');
    });

    it('should handle special characters', () => {
      const specialText = 'Test\n\t\r!@#$%^&*()';
      const result = colors.gray(specialText);
      expect(result).toContain(specialText);
    });
  });

  describe('color support detection', () => {
    it('should disable colors when NO_COLOR is set', () => {
      process.env.NO_COLOR = '1';
      // Clear module cache to re-import with new env
      jest.resetModules();
      const { default: colorsNoColor } = require('../colors');

      expect(colorsNoColor.gray('test')).toBe('test');
      expect(colorsNoColor.supportsColor()).toBe(false);
    });

    it('should disable colors in CI environments', () => {
      process.env.CI = 'true';
      jest.resetModules();
      const { default: colorsCI } = require('../colors');

      expect(colorsCI.gray('test')).toBe('test');
      expect(colorsCI.supportsColor()).toBe(false);
    });

    it('should enable colors when FORCE_COLOR is set', () => {
      process.env.FORCE_COLOR = '1';
      // Mock non-TTY stdout
      Object.defineProperty(process.stdout, 'isTTY', {
        value: false,
        configurable: true,
      });

      jest.resetModules();
      const { default: colorsForced } = require('../colors');
      expect(colorsForced.supportsColor()).toBe(true);

      const result = colorsForced.gray('test');
      expect(result).toMatch(/^\x1b\[90m.*\x1b\[0m$/);
    });

    it('should disable colors when stdout is not TTY', () => {
      Object.defineProperty(process.stdout, 'isTTY', {
        value: false,
        configurable: true,
      });

      jest.resetModules();
      const { default: colorsNoTTY } = require('../colors');

      expect(colorsNoTTY.supportsColor()).toBe(false);
      expect(colorsNoTTY.gray('test')).toBe('test');
    });
  });

  describe('stripColors utility', () => {
    it('should remove ANSI color codes', () => {
      const coloredText = `\x1b[91mhello\x1b[0m \x1b[94mworld\x1b[0m`;
      const stripped = colors.stripColors(coloredText);
      expect(stripped).toBe('hello world');
      expect(stripped).not.toMatch(/\x1b\[[0-9;]*m/);
    });

    it('should handle text without colors', () => {
      const plainText = 'no colors here';
      expect(colors.stripColors(plainText)).toBe(plainText);
    });

    it('should handle multiple color codes in sequence', () => {
      const multiColored = '\x1b[91m\x1b[1mBold Red\x1b[0m\x1b[92mGreen\x1b[0m';
      expect(colors.stripColors(multiColored)).toBe('Bold RedGreen');
    });

    it('should handle empty string', () => {
      expect(colors.stripColors('')).toBe('');
    });
  });

  describe('legacy compatibility', () => {
    it('should maintain same interface as colors package', () => {
      // Test that our implementation has the same methods
      expect(typeof colors.gray).toBe('function');
      expect(typeof colors.red).toBe('function');
      expect(typeof colors.green).toBe('function');
      expect(typeof colors.yellow).toBe('function');
      expect(typeof colors.blue).toBe('function');
      expect(typeof colors.magenta).toBe('function');
      expect(typeof colors.cyan).toBe('function');
      expect(typeof colors.white).toBe('function');
      expect(colors.gray('test')).toEqual(expect.any(String));
    });

    it('should work with existing logger implementation', () => {
      const errorMessage = 'Error: Something went wrong';
      const stack = 'at Function.test\n  at Object.<anonymous>';

      // Test exact usage patterns from logger.ts
      const grayMessage = colors.gray(errorMessage);
      const grayStack = colors.gray(stack ?? '');

      expect(grayMessage).toContain(errorMessage);
      expect(grayStack).toContain(stack);
    });

    it('should handle undefined and null gracefully', () => {
      // Test that it handles edge cases like the original
      expect(() => colors.gray(undefined as any)).toThrow();
      expect(() => colors.gray(null as any)).toThrow();
    });
  });

  describe('default export', () => {
    it('should export colors as default', () => {
      expect(colors).toBeDefined();
      expect(colors.gray).toBeDefined();
      expect(colors.supportsColor).toBeDefined();
      expect(colors.stripColors).toBeDefined();
    });
  });
});
