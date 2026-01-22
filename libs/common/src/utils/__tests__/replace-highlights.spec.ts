import { SHORTCODES_NAME } from '../../constants/shortcodes.constant';
import { IShortcodeService } from '../../services/shortcode/shortcode.types';

import {
  ILogger,
  PlanCardCmsHighlight,
  removeKeys,
  replaceHighlights,
  replaceHighlightsV2,
} from '../replace-highlights';

describe('replace-highlights', () => {
  describe('removeKeys', () => {
    it('should remove specified keys from object', () => {
      const obj = { a: 1, b: 2, c: 3, d: 4 };
      const keysToRemove = ['b', 'd'];
      const result = removeKeys(obj, keysToRemove);
      expect(result).toEqual({ a: 1, c: 3 });
    });

    it('should return same object if no keys to remove', () => {
      const obj = { a: 1, b: 2 };
      const result = removeKeys(obj, []);
      expect(result).toEqual({ a: 1, b: 2 });
    });

    it('should handle removing non-existent keys', () => {
      const obj = { a: 1, b: 2 };
      const result = removeKeys(obj, ['c', 'd']);
      expect(result).toEqual({ a: 1, b: 2 });
    });

    it('should handle empty object', () => {
      const obj = {};
      const result = removeKeys(obj, ['a', 'b']);
      expect(result).toEqual({});
    });

    it('should remove all keys if all are specified', () => {
      const obj = { a: 1, b: 2 };
      const result = removeKeys(obj, ['a', 'b']);
      expect(result).toEqual({});
    });
  });

  describe('replaceHighlights', () => {
    let mockShortcodeService: jest.Mocked<IShortcodeService>;
    let mockLogger: jest.Mocked<ILogger>;

    beforeEach(() => {
      mockShortcodeService = {
        getShortcodes: jest.fn().mockResolvedValue([]),
        renderWithValues: jest.fn(),
      };
      mockLogger = {
        warn: jest.fn(),
      };
    });

    it('should replace highlights with rendered text', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: '{{SHORTCODE_1}}',
          showCheckmarkIcon: true,
        },
        {
          highlightText: '{{SHORTCODE_2}}',
          showCheckmarkIcon: false,
        },
      ];

      mockShortcodeService.renderWithValues
        .mockResolvedValueOnce({ text: 'Replaced Text 1', value: 100 })
        .mockResolvedValueOnce({ text: 'Replaced Text 2', value: 200 });

      const result = await replaceHighlights(highlights, mockShortcodeService, mockLogger);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        highlightText: 'Replaced Text 1',
        showCheckmarkIcon: true,
        value: 100,
      });
      expect(result[1]).toEqual({
        highlightText: 'Replaced Text 2',
        showCheckmarkIcon: false,
        value: 200,
      });
      expect(mockShortcodeService.renderWithValues).toHaveBeenCalledTimes(2);
      expect(mockLogger.warn).not.toHaveBeenCalled();
    });

    it('should handle empty highlights array', async () => {
      const highlights: PlanCardCmsHighlight[] = [];
      const result = await replaceHighlights(highlights, mockShortcodeService, mockLogger);

      expect(result).toEqual([]);
      expect(mockShortcodeService.renderWithValues).not.toHaveBeenCalled();
    });

    it('should preserve original highlight if service throws error', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: '{{SHORTCODE_1}}',
          showCheckmarkIcon: true,
        },
      ];

      const error = new Error('Service error');
      mockShortcodeService.renderWithValues.mockRejectedValueOnce(error);

      const result = await replaceHighlights(highlights, mockShortcodeService, mockLogger);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        highlightText: '{{SHORTCODE_1}}',
        showCheckmarkIcon: true,
      });
      expect(mockLogger.warn).toHaveBeenCalledWith('Error replacing highlight', {
        error,
        highlightText: '{{SHORTCODE_1}}',
      });
    });

    it('should handle partial failures', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: '{{SHORTCODE_1}}',
          showCheckmarkIcon: true,
        },
        {
          highlightText: '{{SHORTCODE_2}}',
          showCheckmarkIcon: false,
        },
      ];

      mockShortcodeService.renderWithValues
        .mockResolvedValueOnce({ text: 'Success', value: 100 })
        .mockRejectedValueOnce(new Error('Service error'));

      const result = await replaceHighlights(highlights, mockShortcodeService, mockLogger);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        highlightText: 'Success',
        showCheckmarkIcon: true,
        value: 100,
      });
      expect(result[1]).toEqual({
        highlightText: '{{SHORTCODE_2}}',
        showCheckmarkIcon: false,
      });
      expect(mockLogger.warn).toHaveBeenCalledTimes(1);
    });

    it('should remove text key from result', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: '{{SHORTCODE_1}}',
          showCheckmarkIcon: true,
        },
      ];

      mockShortcodeService.renderWithValues.mockResolvedValueOnce({
        text: 'Replaced Text',
        value: 100,
        otherKey: 'otherValue',
      });

      const result = await replaceHighlights(highlights, mockShortcodeService, mockLogger);

      expect(result[0]).toEqual({
        highlightText: 'Replaced Text',
        showCheckmarkIcon: true,
        value: 100,
        otherKey: 'otherValue',
      });
      expect(result[0]).not.toHaveProperty('text');
    });
  });

  describe('replaceHighlightsV2', () => {
    let mockShortcodeService: jest.Mocked<IShortcodeService>;
    let mockLogger: jest.Mocked<ILogger>;

    beforeEach(() => {
      mockShortcodeService = {
        getShortcodes: jest.fn().mockResolvedValue([]),
        renderWithValues: jest.fn(),
      };
      mockLogger = {
        warn: jest.fn(),
      };
    });

    it('should format OTIF_DISCOUNT_PRICE with Zero Fee for zero value', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: `{{${SHORTCODES_NAME.UL_OTIF_DISCOUNT_PRICE}}}`,
          showCheckmarkIcon: true,
        },
      ];

      mockShortcodeService.renderWithValues.mockResolvedValueOnce({
        text: '',
        value: 0,
      });

      const result = await replaceHighlightsV2(highlights, mockShortcodeService, mockLogger);

      expect(result[0].highlightText).toBe(`{{${SHORTCODES_NAME.UL_OTIF_DISCOUNT_PRICE}}}`);
      expect(result[0].shortcodes).toEqual({
        [SHORTCODES_NAME.UL_OTIF_DISCOUNT_PRICE]: { value: 'Zero' },
      });
    });

    it('should format OTIF_DISCOUNT_PRICE_STRIKEOUT with dollar sign', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: `{{${SHORTCODES_NAME.UL_OTIF_PRICE_STRIKEOUT}}}`,
          showCheckmarkIcon: true,
        },
      ];

      mockShortcodeService.renderWithValues.mockResolvedValueOnce({
        text: '',
        crossedoutvalue: 150,
      });

      const result = await replaceHighlightsV2(highlights, mockShortcodeService, mockLogger);

      expect(result[0].highlightText).toBe(`{{${SHORTCODES_NAME.UL_OTIF_PRICE_STRIKEOUT}}}`);
      expect(result[0].shortcodes).toEqual({
        [SHORTCODES_NAME.UL_OTIF_PRICE_STRIKEOUT]: { crossedOutValue: '150' },
      });
    });

    it('should handle non-shortcode tokens', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: 'Regular text without shortcodes',
          showCheckmarkIcon: true,
        },
      ];

      const result = await replaceHighlightsV2(highlights, mockShortcodeService, mockLogger);

      expect(result[0].highlightText).toBe('Regular text without shortcodes');
      expect(result[0].shortcodes).toBeUndefined();
      expect(mockShortcodeService.renderWithValues).not.toHaveBeenCalled();
    });

    it('should handle shortcode service returning different keys', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: '{{CUSTOM_SHORTCODE}}',
          showCheckmarkIcon: true,
        },
      ];

      mockShortcodeService.renderWithValues.mockResolvedValueOnce({
        text: '',
        CUSTOM_SHORTCODE: 'custom value',
      });

      const result = await replaceHighlightsV2(highlights, mockShortcodeService, mockLogger);

      expect(result[0].highlightText).toBe('{{CUSTOM_SHORTCODE}}');
      expect(result[0].shortcodes).toEqual({
        CUSTOM_SHORTCODE: { value: 'custom value' },
      });
    });

    it('should handle error and return original highlight', async () => {
      const highlights: PlanCardCmsHighlight[] = [
        {
          highlightText: '{{SHORTCODE_1}}',
          showCheckmarkIcon: true,
        },
      ];

      const error = new Error('Service error');
      mockShortcodeService.renderWithValues.mockRejectedValueOnce(error);

      const result = await replaceHighlightsV2(highlights, mockShortcodeService, mockLogger);

      expect(result[0]).toEqual({
        highlightText: '{{SHORTCODE_1}}',
        showCheckmarkIcon: true,
      });
      expect(mockLogger.warn).toHaveBeenCalledWith('Error replacing highlight', {
        error,
        highlightText: '{{SHORTCODE_1}}',
      });
    });
  });
});
