/**
 * Interpolates SQL query parameters by replacing the 'current_date' keyword with the provided date value (ISO string).
 * If 'current_date' is present in the query, it will be replaced with the ISO string of the date from params.currentDate or new Date().
 *
 * @param query - The SQL query string containing 'current_date' as a placeholder
 * @param params - Object containing possible 'currentDate' value
 * @returns The interpolated SQL query string with 'current_date' substituted
 *
 * @example
 * ```typescript
 * const query = "SELECT * FROM bookings WHERE created_at > current_date";
 *
 * const result = interpolateParams(query);
 * console.log(result);
 * // Output: "SELECT * FROM bookings WHERE created_at > '2023-01-01T00:00:00.000Z'"
 * ```
 */

const currentDateRegex = /current_date/g;

export function interpolateParams(query: string): string {
  if (currentDateRegex.test(query)) {
    const date = new Date();
    return query.replace(currentDateRegex, `'${date.toISOString()}'`);
  }
  return query;
}
