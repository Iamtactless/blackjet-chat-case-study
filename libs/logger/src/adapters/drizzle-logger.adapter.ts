import { type Logger as DrizzleLogger } from 'drizzle-orm/logger';

import { Logger } from '../logger';

/**
 * Creates a logger object compatible with Drizzle ORM
 *
 * @param serviceName Name of the service for logging
 * @returns A logger object compatible with Drizzle ORM
 */
export function createDrizzleLogger(serviceName: string): DrizzleLogger {
  const logger = new Logger(`${serviceName}:drizzle`);

  return {
    logQuery: (query: string, params: unknown[]) => {
      // Skip logging heartbeat/ping queries
      if (query.includes('SELECT 1') || query.includes('/* ping */')) {
        return;
      }

      // Format parameters as a string for logging
      // const formattedParams = params.length > 0 ? `\nParameters: ${JSON.stringify(params, null, 2)}` : '';

      // Include params in the metadata object for structured logging
      logger.debug('Executing query', {
        query,
        params: params.length > 0 ? params : undefined,
      });
    },
  };
}
