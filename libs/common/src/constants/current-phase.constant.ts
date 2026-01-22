export const CURRENT_PHASE_DB_ID = 'singleton';

export const CURRENT_PHASE_ID = {
  PREORDER: 'PREORDER',
  NORMAL: 'NORMAL',
} as const;

export type CurrentPhaseId = (typeof CURRENT_PHASE_ID)[keyof typeof CURRENT_PHASE_ID];
