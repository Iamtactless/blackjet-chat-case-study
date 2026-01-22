import { InternalServerErrorException } from '@nestjs/common';
import { differenceInDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

import { AUSTRALIA_TIMEZONE, isAustraliaMidnight } from './date-time';

export const getProratedAmount = ({
  periodPrice,
  periodFromAustraliaDate,
  periodToAustraliaDate,
  chargeableFromAustraliaDate,
  chargeableToAustraliaDate,
}: {
  periodPrice: number;
  periodFromAustraliaDate: Date;
  periodToAustraliaDate: Date;
  chargeableFromAustraliaDate: Date;
  chargeableToAustraliaDate: Date;
}): number => {
  if (
    !isAustraliaMidnight(periodFromAustraliaDate) ||
    !isAustraliaMidnight(periodToAustraliaDate) ||
    !isAustraliaMidnight(chargeableFromAustraliaDate) ||
    !isAustraliaMidnight(chargeableToAustraliaDate)
  ) {
    throw new InternalServerErrorException('Date must be at midnight in Australia timezone');
  }

  const periodDays = differenceInDays(
    toZonedTime(periodToAustraliaDate, AUSTRALIA_TIMEZONE),
    toZonedTime(periodFromAustraliaDate, AUSTRALIA_TIMEZONE),
  );

  const chargeableDays = differenceInDays(
    toZonedTime(chargeableToAustraliaDate, AUSTRALIA_TIMEZONE),
    toZonedTime(chargeableFromAustraliaDate, AUSTRALIA_TIMEZONE),
  );

  return Math.round(((periodPrice * chargeableDays) / periodDays) * 100) / 100;
};
