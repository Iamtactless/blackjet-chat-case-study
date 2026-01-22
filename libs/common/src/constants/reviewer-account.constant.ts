/**
 * Reviewer account configuration
 */
export const REVIEWER_CONFIG = {
  email: 'reviewer@blackjet.au',
  fullLegalName: 'App Reviewer',
  preferredName: null,
  birthday: new Date('1980-01-01'),
  phone: '+61-411111111',
  otpCode: '787222',
  membershipType: 'Unlimited Elite',
  guestPasses: 8,
  resetVouchers: 16,
  isVerified: true,
} as const;
