export const SCHEDULER_NAMES = {
  AUTO_END_INACTIVE_SESSIONS: 'auto-end-inactive-sessions',
} as const;

export const SCHEDULER_DEFAULT_TIMES = {
  AUTO_END_INACTIVE_SESSIONS: '0 1 * * *', // Every day at 1 AM
};
