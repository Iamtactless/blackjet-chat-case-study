import { endOfDay, startOfDay } from 'date-fns';
import { formatInTimeZone, fromZonedTime, toZonedTime } from 'date-fns-tz';

export const AUSTRALIA_TIMEZONE = 'Australia/Sydney';

export const isAustraliaMidnight = (date: Date): boolean => {
  const australiaTime = toZonedTime(date, AUSTRALIA_TIMEZONE);
  const startOfCurrentDay = startOfDay(australiaTime);
  return australiaTime.getTime() === startOfCurrentDay.getTime();
};

export const startOfDayAustralia = (date: Date): Date => {
  const australiaTime = toZonedTime(date, AUSTRALIA_TIMEZONE);
  return fromZonedTime(startOfDay(australiaTime), AUSTRALIA_TIMEZONE);
};

export const endOfDayAustralia = (date: Date): Date => {
  const australiaTime = toZonedTime(date, AUSTRALIA_TIMEZONE);
  return fromZonedTime(endOfDay(australiaTime), AUSTRALIA_TIMEZONE);
};

export const getInvoiceDateRange = ({
  activationDate,
  nextRenewalDate,
}: {
  activationDate: Date | null;
  nextRenewalDate: Date | null;
}): string | null => {
  if (!activationDate || !nextRenewalDate) {
    return null;
  }

  return `${formatInTimeZone(
    activationDate,
    AUSTRALIA_TIMEZONE,
    'dd MMM yyyy',
  )} to ${formatInTimeZone(
    new Date(nextRenewalDate.getTime() - 1),
    AUSTRALIA_TIMEZONE,
    'dd MMM yyyy',
  )}`;
};
