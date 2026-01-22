/**
 * Shared types for shortcode functionality
 */

import { MainSchema } from '@blackjet/database';

export type RenderResult = {
  text: string;
  [key: string]: string | number;
};

export interface IShortcodeService {
  renderWithValues(
    template: string,
    preloadedShortcodes: MainSchema.Shortcode[],
  ): Promise<RenderResult>;

  getShortcodes(names?: string[]): Promise<MainSchema.Shortcode[]>;
}
