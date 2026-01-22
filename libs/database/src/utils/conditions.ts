import { gt, isNull, or } from 'drizzle-orm';

import { userMembershipAddons, userMemberships } from '../schemas/main';

export const membershipHasNotEndedCond = (
  tableSchema: Omit<
    typeof userMemberships,
    '_' | '$inferSelect' | '$inferInsert' | 'getSQL' | 'enableRLS'
  >,
) => or(isNull(tableSchema.endedAt), gt(tableSchema.endedAt, new Date()))!;

export const membershipAddonHasNotEndedCond = (
  tableSchema: Omit<
    typeof userMembershipAddons,
    '_' | '$inferSelect' | '$inferInsert' | 'getSQL' | 'enableRLS'
  >,
) => or(isNull(tableSchema.endedAt), gt(tableSchema.endedAt, new Date()))!;
