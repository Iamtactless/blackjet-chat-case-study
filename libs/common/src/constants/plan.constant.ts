export const PLAN_CARD_CMS_NAME = {
  UNLIMITED: 'Card on unlimited membership',
  FREE_PREVIEW: 'Card on free preview',
  UNLIMITED_UPGRADE: 'Card on upgrade membership',
  UNLIMITED_ELITE_DOWNGRADE: 'Card on downgrade membership',
  ESSENTIAL: 'Card on essential membership',
} as const;

export const PLAN_CARD_TYPE_MAP: Record<string, string> = {
  'primary-first-timer': 'PRIMARY_FIRST_TIMER',
  'primary-preorder': 'PRIMARY_PREORDER',
  'primary-returnee': 'PRIMARY_RETURNEE',
  'payment-first-timer': 'PAYMENT_FIRST_TIMER',
  'payment-preorder': 'PAYMENT_PREORDER',
  'payment-returnee': 'PAYMENT_RETURNEE',
  'my-membership': 'MY_MEMBERSHIP',
  'upgrade-to': 'UPGRADE_TO',
  'downgrade-to': 'DOWNGRADE_TO',
  primary: 'PRIMARY',
  payment: 'PAYMENT',
};

export type PlanCardTypeKey = keyof typeof PLAN_CARD_TYPE_MAP;
export type PlanCardTypeValue = (typeof PLAN_CARD_TYPE_MAP)[PlanCardTypeKey];

export const PLAN_CARD_TYPE = {
  PRIMARY_FIRST_TIMER: 'primary-first-timer',
  PRIMARY_PREORDER: 'primary-preorder',
  PRIMARY_RETURNEE: 'primary-returnee',
  PAYMENT_FIRST_TIMER: 'payment-first-timer',
  PAYMENT_PREORDER: 'payment-preorder',
  PAYMENT_RETURNEE: 'payment-returnee',
  MY_MEMBERSHIP: 'my-membership',
  UPGRADE_TO: 'upgrade-to',
  DOWNGRADE_TO: 'downgrade-to',
  PRIMARY: 'primary',
  PAYMENT: 'payment',
} as const;
