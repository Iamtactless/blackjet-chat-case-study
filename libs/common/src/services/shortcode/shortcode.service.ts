import { inArray, MainSchema } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Inject, Injectable } from '@nestjs/common';

import { interpolateParams } from '../../utils/interpolate-params';
import { DatabaseService } from '../database/database.service';

import { IShortcodeService, RenderResult } from './shortcode.types';

/**
 * Service to render templates by processing shortcodes from the DB,
 * returning both the original template text and a map of values.
 *
 * Supports two types of shortcodes:
 * - Static: The query field contains a literal string value that is used directly
 * - Dynamic: The query field contains a SQL query that is executed to get the value
 */
@Injectable()
export class ShortcodeService implements IShortcodeService {
  private readonly logger = new Logger(ShortcodeService.name);
  private placeholderRe = /{{\s*([^}]+)\s*}}/g;

  constructor(
    @Inject('DatabaseService')
    private readonly db: DatabaseService,
  ) {}
  getShortcodes(names?: string[]): Promise<MainSchema.Shortcode[]> {
    return this.db
      .mainDb!.select()
      .from(MainSchema.shortcodes)
      .where(names ? inArray(MainSchema.shortcodes.name, names) : undefined);
  }

  /**
   * Finds all {{Placeholders}} in `template`, looks up each
   * placeholder's definition, processes them based on type (static or dynamic),
   * and returns an object containing:
   * - `text`: the original template (placeholders intact)
   * - one property per placeholder, camelCased key, value from shortcode
   *
   * @param template - CMS text with placeholders
   */
  async renderWithValues(
    template: string,
    shortcodes: MainSchema.Shortcode[],
  ): Promise<RenderResult> {
    // Extract unique placeholder names
    const names = Array.from(new Set([...template.matchAll(this.placeholderRe)].map(m => m[1])));
    const result: RenderResult = { text: template };
    if (!names.length) return result;

    // Load definitions
    const db = this.db.mainDb;
    if (!db) {
      this.logger.error('Database not connected');
      throw new Error('Database not connected');
    }

    this.logger.debug('Processing shortcodes', { count: shortcodes.length, names });

    // Process shortcodes based on type
    for (const { name, type, query } of shortcodes) {
      try {
        if (type === 'static') {
          // For static shortcodes, the query field is the literal value
          // Always use "value" as the property name for static shortcodes
          result.value = query;
        } else {
          // For dynamic shortcodes, execute the SQL query
          const sqlQuery = interpolateParams(query);
          const { rows } = await db.execute(sqlQuery);
          for (const row of rows) {
            const rawName = row.name?.toString() ?? name;
            const prop = rawName
              .replace(/[^a-zA-Z0-9 ]/g, '')
              .trim()
              .split(' ')
              .filter(Boolean)
              .map((word, i) =>
                i === 0 ? word.toLowerCase() : word[0].toUpperCase() + word.slice(1).toLowerCase(),
              )
              .join('');
            result[prop] = row.value as string | number;
          }
        }
      } catch (error) {
        this.logger.error('Error processing shortcode', { name, type, error });
        throw error;
      }
    }

    return result;
  }
}
