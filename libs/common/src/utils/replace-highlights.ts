import { SHORTCODES_NAME } from '../constants/shortcodes.constant';
import { IShortcodeService } from '../services/shortcode/shortcode.types';

import { formatMoney } from './format-money';

export type PlanCardCmsHighlight = {
  highlightText: string;
  showCheckmarkIcon: boolean;
  shortcodes?: {
    [key: string]: {
      [key: string]: string | number;
    };
  };
};

export interface ILogger {
  warn(message: string, context?: unknown): void;
}

export const removeKeys = (obj: Record<string, unknown>, keys: string[]) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

export async function replaceHighlights(
  highlights: PlanCardCmsHighlight[],
  shortcodeService: IShortcodeService,
  logger: ILogger,
): Promise<PlanCardCmsHighlight[]> {
  const shortcodes = await shortcodeService.getShortcodes();
  return Promise.all(
    highlights.map(async h => {
      try {
        const result = await shortcodeService.renderWithValues(h.highlightText, shortcodes);
        return {
          ...h,
          highlightText: result.text,
          ...removeKeys(result, ['text']),
        };
      } catch (error) {
        logger.warn('Error replacing highlight', {
          error,
          highlightText: h.highlightText,
        });
        return h;
      }
    }),
  );
}

function extractShortcodeTokens(text: string): string[] {
  return text.match(/{{[^}]+}}/g) || [];
}

function formatRawValueIfNeeded(
  rawValue: string | number | null,
  shortcodeName: string,
): string | number | null {
  if (rawValue == null) return null;

  if (shortcodeName === SHORTCODES_NAME.UL_OTIF_DISCOUNT_PRICE) {
    return formatMoney(rawValue, { replaceZeroWith: 'Zero' });
  }
  if (
    ([SHORTCODES_NAME.UL_OTIF_PRICE_STRIKEOUT, SHORTCODES_NAME.UL_OTIF_PRICE] as string[]).includes(
      shortcodeName,
    )
  ) {
    return formatMoney(rawValue);
  }
  return rawValue;
}

export async function replaceHighlightsV2(
  highlights: PlanCardCmsHighlight[],
  shortcodeService: IShortcodeService,
  logger: ILogger,
): Promise<PlanCardCmsHighlight[]> {
  const allShortcodeNames = highlights
    .flatMap(h => extractShortcodeTokens(h.highlightText))
    .map(token => token.slice(2, -2));

  if (allShortcodeNames.length === 0) {
    return highlights;
  }

  const shortcodes = await shortcodeService.getShortcodes(allShortcodeNames);

  return Promise.all(
    highlights.map(async h => {
      try {
        const inlineShortCodes = extractShortcodeTokens(h.highlightText);
        let resolvedShortcodes:
          | {
              [key: string]: {
                [key: string]: string | number | null;
              };
            }
          | undefined = undefined;

        await Promise.all(
          inlineShortCodes.map(async token => {
            if (token.startsWith('{{') && token.endsWith('}}')) {
              const shortcodeName = token.slice(2, -2);
              const result = await shortcodeService.renderWithValues(token, shortcodes);
              const valueType =
                shortcodeName === SHORTCODES_NAME.UL_OTIF_PRICE_STRIKEOUT
                  ? 'crossedOutValue'
                  : 'value';

              const rawValue: string | number | null =
                result.crossedoutvalue ?? result.value ?? result[shortcodeName];

              const value = formatRawValueIfNeeded(rawValue, shortcodeName);

              resolvedShortcodes = resolvedShortcodes ?? {};
              resolvedShortcodes[shortcodeName] =
                // This is the value of the shortcode as current implementation is returning different keys
                // Ideally, we should return only a single key and value for each shortcode.
                // If there needs to be more than one key and value, then they should be different shortcodes.
                { [valueType]: value };
            }
            return token;
          }),
        ).then(texts => texts.join(' '));

        return {
          ...h,
          shortcodes: resolvedShortcodes,
        };
      } catch (error) {
        logger.warn('Error replacing highlight', {
          error,
          highlightText: h.highlightText,
        });
        return h;
      }
    }),
  );
}
