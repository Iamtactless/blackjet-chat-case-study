/**
 * Returns a Date representing "now minus N days" using UTC arithmetic.
 * Using UTC avoids DST/local-time surprises when subtracting days.
 */
export function daysAgoUtc(days: number): Date {
  const d = new Date();
  // prefer manipulating the UTC date to avoid timezone shifts
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}
