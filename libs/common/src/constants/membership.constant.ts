export const MEMBERSHIP = {
  FREE_PREVIEW: 'Free Preview',
  UNLIMITED: 'Unlimited',
  UNLIMITED_ELITE: 'Unlimited Elite',
  ESSENTIAL: 'Essential',
} as const;

export const MEMBERSHIP_ORDER = [
  MEMBERSHIP.FREE_PREVIEW,
  MEMBERSHIP.UNLIMITED,
  MEMBERSHIP.UNLIMITED_ELITE,
] as const;

export const MEMBERSHIP_DOWNGRADE = 'MEMBERSHIP_DOWNGRADE';
export const MEMBERSHIP_AWARD = 'MEMBERSHIP_AWARD';
export const MEMBERSHIP_RECURRING_PAYMENT = 'RECURRING_PAYMENT';
export const MEMBERSHIP_TERMINATE_GRACE = 'GRACE_TERMINATION';

export const MEMBERSHIP_DOWNGRADE_MAPPING = {
  [MEMBERSHIP.UNLIMITED_ELITE]: MEMBERSHIP.UNLIMITED,
  [MEMBERSHIP.UNLIMITED]: null, // No downgrade from Unlimited (Free Preview excluded)
  [MEMBERSHIP.FREE_PREVIEW]: null, // No downgrade for lowest tier
} as const;

export const MEMBERSHIP_DOWNGRADE_LOG_STATUS = {
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
} as const;

export const AVAILABLE_REUSABLES_UNLIMITED = 2;
export const AVAILABLE_REUSABLES_UNLIMITED_ELITE = 4;

export const MEMBERSHIP_MESSAGES = {
  AUTO_RENEW_ENABLED: 'Auto-renewal is enabled and cannot be disabled manually',
  AUTO_RENEW_DISABLED: 'Auto-renewal is disabled due to membership termination',

  // Get User Membership
  USER_MEMBERSHIP_FETCHED: 'User membership fetched successfully',

  // Change renewal Day
  PURCHASE_CHANGE_RENEWAL_DAY_SUCCESS: 'Renewal day changed successfully',
  CALCULATE_CHANGE_RENEWAL_DAY_SUCCESS: 'Renewal day calculated successfully',

  // Activate
  ACTIVATED_SUCCESSFULLY: 'Membership activated successfully',

  // Upgrade
  UPGRADE_SUCCESS: 'Membership upgrade completed successfully',
  UPGRADE_AVAILABLE: 'Upgrade membership available',
  CHANGE_AVAILABLE: 'Change membership details',

  // Downgrade
  DOWNGRADE_SUCCESS: 'Membership downgrade completed successfully',
  DOWNGRADE_SCHEDULED: 'Membership downgrade scheduled for next renewal date',
  NO_DOWNGRADE_AVAILABLE:
    'No downgrade membership available, you are already on the lowest membership',
  DOWNGRADE_REFUND_REASON: 'Full refund for unused membership',
  TERMINATION_REFUND_REASON: 'Full refund for unused membership',
} as const;

export const MEMBERSHIP_IDS = {
  FREE_PREVIEW: '0197354d-6392-776c-82e8-ece909581102',
  UNLIMITED: '0197354d-57f6-76e9-8192-37ffe1697ca0',
  UNLIMITED_ELITE: '0197354d-5df4-7319-9ff3-0b6bc1633c9f',
} as const;

export const INITIATION_FEE_ITEM_ID = 'OTIF'; // One-time Initiation Fee

export const DISPLAY_UPGRADE_MEMBERSHIP_BY_ID = {
  [MEMBERSHIP_IDS.UNLIMITED_ELITE]: `Upgrade to ${MEMBERSHIP.UNLIMITED_ELITE} Membership`,
} as const;

export const LONG_MEMBERSHIP_NAME_BY_ID = {
  [MEMBERSHIP_IDS.FREE_PREVIEW]: `${MEMBERSHIP.FREE_PREVIEW} Membership`,
  [MEMBERSHIP_IDS.UNLIMITED]: `${MEMBERSHIP.UNLIMITED} Membership`,
  [MEMBERSHIP_IDS.UNLIMITED_ELITE]: `${MEMBERSHIP.UNLIMITED_ELITE} Membership`,
} as const;

export const PREORDER_MEMBERSHIP_NAME_BY_ID = {
  [MEMBERSHIP_IDS.FREE_PREVIEW]: `${MEMBERSHIP.FREE_PREVIEW} Pre-Order`,
  [MEMBERSHIP_IDS.UNLIMITED]: `${MEMBERSHIP.UNLIMITED} Pre-Order`,
  [MEMBERSHIP_IDS.UNLIMITED_ELITE]: `${MEMBERSHIP.UNLIMITED_ELITE} Pre-Order`,
} as const;

export const PREACTIVATION_MEMBERSHIP_NAME_BY_ID = {
  [MEMBERSHIP_IDS.FREE_PREVIEW]: `${MEMBERSHIP.FREE_PREVIEW} Pre-Activation`,
  [MEMBERSHIP_IDS.UNLIMITED]: `${MEMBERSHIP.UNLIMITED} Pre-Activation`,
  [MEMBERSHIP_IDS.UNLIMITED_ELITE]: `${MEMBERSHIP.UNLIMITED_ELITE} Pre-Activation`,
} as const;

export const MEMBERSHIP_NAME_BY_ID = {
  [MEMBERSHIP_IDS.FREE_PREVIEW]: MEMBERSHIP.FREE_PREVIEW,
  [MEMBERSHIP_IDS.UNLIMITED]: MEMBERSHIP.UNLIMITED,
  [MEMBERSHIP_IDS.UNLIMITED_ELITE]: MEMBERSHIP.UNLIMITED_ELITE,
} as const;

export const MEMBERSHIP_ID_BY_NAME = {
  [MEMBERSHIP.FREE_PREVIEW]: MEMBERSHIP_IDS.FREE_PREVIEW,
  [MEMBERSHIP.UNLIMITED]: MEMBERSHIP_IDS.UNLIMITED,
  [MEMBERSHIP.UNLIMITED_ELITE]: MEMBERSHIP_IDS.UNLIMITED_ELITE,
} as const;

export const LONG_PREORDER_MEMBERSHIP_NAME_BY_ID = {
  [MEMBERSHIP_IDS.FREE_PREVIEW]: `${MEMBERSHIP.FREE_PREVIEW} Membership Pre-Order`,
  [MEMBERSHIP_IDS.UNLIMITED]: `${MEMBERSHIP.UNLIMITED} Membership Pre-Order`,
  [MEMBERSHIP_IDS.UNLIMITED_ELITE]: `${MEMBERSHIP.UNLIMITED_ELITE} Membership Pre-Order`,
} as const;

export const LONG_PREACTIVATION_MEMBERSHIP_NAME_BY_ID = {
  [MEMBERSHIP_IDS.FREE_PREVIEW]: `${MEMBERSHIP.FREE_PREVIEW} Pre-Activation Membership`,
  [MEMBERSHIP_IDS.UNLIMITED]: `${MEMBERSHIP.UNLIMITED} Pre-Activation Membership`,
  [MEMBERSHIP_IDS.UNLIMITED_ELITE]: `${MEMBERSHIP.UNLIMITED_ELITE} Pre-Activation Membership`,
} as const;

export const ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME = 'allow_membership_activation';
