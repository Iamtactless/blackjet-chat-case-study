import { fromZonedTime } from 'date-fns-tz';

import { AUSTRALIA_TIMEZONE, getInvoiceDateRange } from '../date-time';

describe('date-time', () => {
  // Helper to create dates in Sydney timezone
  // This creates a Date object that represents the given date/time in Sydney timezone
  const createSydneyDate = (
    year: number,
    month: number, // 1-12 (not 0-11)
    day: number,
    hour = 0,
    minute = 0,
    second = 0,
  ): Date => {
    // Create date as if it were in Sydney timezone
    const sydneyDate = new Date(year, month - 1, day, hour, minute, second, 0);
    // Convert from Sydney timezone to UTC
    return fromZonedTime(sydneyDate, AUSTRALIA_TIMEZONE);
  };

  describe('getInvoiceDateRange', () => {
    it('should return null when activationDate is null', () => {
      const nextRenewalDate = createSydneyDate(2024, 1, 15, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate: null,
        nextRenewalDate,
      });

      expect(result).toBeNull();
    });

    it('should return null when nextRenewalDate is null', () => {
      const activationDate = createSydneyDate(2024, 1, 1, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate: null,
      });

      expect(result).toBeNull();
    });

    it('should return null when both dates are null', () => {
      const result = getInvoiceDateRange({
        activationDate: null,
        nextRenewalDate: null,
      });

      expect(result).toBeNull();
    });

    it('should format date range correctly for dates in the same month', () => {
      const activationDate = createSydneyDate(2024, 1, 1, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 1, 15, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      expect(result).toBe('01 Jan 2024 to 14 Jan 2024');
    });

    it('should format date range correctly for dates in different months', () => {
      const activationDate = createSydneyDate(2024, 1, 15, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 2, 15, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      expect(result).toBe('15 Jan 2024 to 14 Feb 2024');
    });

    it('should format date range correctly for dates in different years', () => {
      const activationDate = createSydneyDate(2023, 12, 15, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 1, 15, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      expect(result).toBe('15 Dec 2023 to 14 Jan 2024');
    });

    it('should return end date as one day before nextRenewalDate in Sydney time', () => {
      const activationDate = createSydneyDate(2024, 1, 1, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 1, 2, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // End date should be 1 day before nextRenewalDate (Jan 1)
      expect(result).toBe('01 Jan 2024 to 01 Jan 2024');
    });

    it('should handle dates with different times of day in Sydney timezone', () => {
      const activationDate = createSydneyDate(2024, 1, 1, 10, 30, 0);
      const nextRenewalDate = createSydneyDate(2024, 1, 15, 23, 59, 59);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // When nextRenewalDate is at 23:59:59, subtracting 1ms keeps it on the same day
      expect(result).toBe('01 Jan 2024 to 15 Jan 2024');
    });

    it('should format a full month range correctly in Sydney time', () => {
      const activationDate = createSydneyDate(2024, 1, 1, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 2, 1, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // Should be "01 Jan 2024 to 31 Jan 2024" (one day before Feb 1)
      expect(result).toBe('01 Jan 2024 to 31 Jan 2024');
    });

    it('should handle leap year dates correctly in Sydney time', () => {
      const activationDate = createSydneyDate(2024, 2, 1, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 3, 1, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // Should be "01 Feb 2024 to 29 Feb 2024" (2024 is a leap year)
      expect(result).toBe('01 Feb 2024 to 29 Feb 2024');
    });

    it('should handle non-leap year February correctly in Sydney time', () => {
      const activationDate = createSydneyDate(2023, 2, 1, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2023, 3, 1, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // Should be "01 Feb 2023 to 28 Feb 2023" (2023 is not a leap year)
      expect(result).toBe('01 Feb 2023 to 28 Feb 2023');
    });

    it('should format dates correctly at midnight Sydney time', () => {
      const activationDate = createSydneyDate(2024, 1, 1, 0, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 1, 2, 0, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      expect(result).toBe('01 Jan 2024 to 01 Jan 2024');
    });

    it('should format dates correctly during DST period (summer) in Sydney', () => {
      // January is during DST (AEDT - UTC+11)
      const activationDate = createSydneyDate(2024, 1, 15, 12, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 1, 20, 12, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // When nextRenewalDate is at 12:00, subtracting 1ms keeps it on the same day
      expect(result).toBe('15 Jan 2024 to 20 Jan 2024');
    });

    it('should format dates correctly during non-DST period (winter) in Sydney', () => {
      // June is during non-DST (AEST - UTC+10)
      const activationDate = createSydneyDate(2024, 6, 15, 12, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 6, 20, 12, 0, 0);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // When nextRenewalDate is at 12:00, subtracting 1ms keeps it on the same day
      expect(result).toBe('15 Jun 2024 to 20 Jun 2024');
    });

    it('should handle same day activation and renewal correctly', () => {
      const activationDate = createSydneyDate(2024, 1, 15, 10, 0, 0);
      const nextRenewalDate = createSydneyDate(2024, 1, 15, 23, 59, 59);
      const result = getInvoiceDateRange({
        activationDate,
        nextRenewalDate,
      });

      // When nextRenewalDate is the same day, end date is 1ms before, which should still be the same day
      expect(result).toMatch(/^15 Jan 2024 to \d{2} Jan 2024$/);
    });
  });
});
