export const APPROVED_ERROR_CONSTANTS: Record<string, { code: string; message: string }> = {
  DECLINED_CARD: {
    code: 'declined-card',
    message: 'Your card was declined. Please try again or use a different card.',
  },
  PAYMENT_GATEWAY_ERROR: {
    code: 'payment-gateway-error',
    message: "Something didn't work as expected. Please try the payment again or contact support",
  },
  INVOICE_DOWNLOAD_FAILED: {
    code: 'invoice-download-failed',
    message:
      "Something didn't work as expected. Please try retrieving the invoice again or contact support",
  },
  EMAIL_INVOICE_FAILED: {
    code: 'email-invoice-failed',
    message:
      "Something didn't work as expected. Please try emailing the invoice again or contact support",
  },
  DUPLICATE_CARD: {
    code: 'duplicate-card',
    message: 'Looks like this card is already saved to your account.',
  },
  FULL_LEGAL_NAME_REQUIRED: {
    code: 'full-legal-name-required',
    message: 'For compliance with aviation regulations, we need your full legal name.',
  },
  INVALID_DATE_FOR_MONTH: {
    code: 'invalid-date-for-month',
    message:
      "Oops! <Month Inputted> doesn't have a 31st.  Please check and select a valid dateOROops! February doesn't have a 30st.  Please check and select a valid date",
  },
  BIRTHDAY_MUST_BE_IN_PAST: {
    code: 'birthday-must-be-in-past',
    message: 'Oops! Your birthday must be a date in the past.',
  },
  UNSUPPORTED_CARD_TYPE: {
    code: 'unsupported-card-type',
    message: 'We currently accept Amex, Visa, and Mastercard.',
  },
  PET_PROFILE_REQUIRED: {
    code: 'pet-profile-required',
    message:
      "Heads up! Please fill out your pet's profile first to proceed with signing this document",
  },
  DUPLICATE_GUEST: {
    code: 'duplicate-guest',
    message: 'It looks like this guest has already been added to your booking',
  },
  UNSUPPORTED_RECIPIENT_PHONE_NUMBER: {
    code: 'unsupported-recipient-phone-number',
    message:
      'Unfortunately, we do not support phone numbers with ${{recipient_phone_code}} country code',
  },
  INVALID_PHONE_NUMBER: {
    code: 'invalid-phone-number',
    message:
      "Phone number not recognized.  Start with '+' followed by the country code (e.g., +61 412 345 678).",
  },
  INVALID_EMAIL: {
    code: 'invalid-email',
    message: 'Please provide a valid email address (e.g., john@icloud.com)',
  },
  INVALID_OTP: {
    code: 'invalid-otp',
    message: "The code you've entered is incorrect",
  },
  PET_WEIGHT_LIMIT_EXCEEDED: {
    code: 'pet-weight-limit-exceeded',
    message:
      'Oops! Your pet exceeds the 32kg combined weight limit for us to safely transport on-board',
  },
  UNSUPPORTED_FILE_FORMAT: {
    code: 'unsupported-file-format',
    message:
      'For security reasons, we accept only these file formats: .pdf, .png, .jpg, .jpeg, .gif, .webp, .mp4, .mov, .webm, .mp3, .wav.',
  },
  FILE_UPLOAD_LIMIT_EXCEEDED: {
    code: 'file-upload-limit-exceeded',
    message: 'Oops! Only 4 files can be uploaded at a time',
  },
  CV_SIZE_LIMIT_EXCEEDED: {
    code: 'cv-size-limit-exceeded',
    message: 'Oops! One or more files are too large. Please upload files under 10 MB each',
  },
  FILE_SIZE_LIMIT_EXCEEDED: {
    code: 'file-size-limit-exceeded',
    message: 'Oops! One or more files are too large. Please upload files under 10 MB each',
  },
  INVALID_CHARACTERS_IN_INPUT: {
    code: 'invalid-characters-in-input',
    message: "Oops! Your input contains characters that aren't allowed. Please try again",
  },
  BLACKLISTED_CARD: {
    code: 'blacklisted-card',
    message: 'We are unable to accept this card (error code 750)',
  },
  FILE_UPLOAD_FAILED: {
    code: 'file-upload-failed',
    message: 'Hmm… the network seems unstable. Please try again',
  },
  INVOICE_DOWNLOAD_ERROR: {
    code: 'invoice-download-error',
    message:
      "Something didn't work as expected. Please try downloading the invoice again or contact support",
  },
  INTERNAL_SERVER_ERROR: {
    code: 'internal-server-error',
    message: "Something didn't work as expected. Please try again or contact support",
  },
  EMAIL_SIGNED_PDF_FAILED: {
    code: 'email-signed-pdf-failed',
    message: "Something didn't work as expected. Please try again or contact support",
  },
  GIFT_CARD_REDEEM_FAILED: {
    code: 'gift-card-redeem-failed',
    message:
      "Something didn't work as expected. Please try redeeming the gift card again or contact support",
  },
  VERIFICATION_LINK_SENT: {
    code: 'verification-link-sent',
    message: 'Verification link sent! Please check your email',
  },
  SURVEY_ANSWER_REQUIRED: {
    code: 'survey-answer-required',
    message: "Oops! You haven't selected an answer yet. Please choose one to submit",
  },
  USER_DEACTIVATED: {
    code: 'user-deactivated',
    message:
      "Something didn't work as expected, and we couldn't log you in. Please try again or contact support.",
  },
  INVALID_ITEM_PRICE: {
    code: 'invalid-item-price',
    message: "Something didn't work as expected. Please contact support",
  },
  CHAT_FILE_SIZE_LIMIT_EXCEEDED: {
    code: 'chat-file-size-limit-exceeded',
    message: 'Oops! This file is too large. Please upload a file smaller than 25 MB',
  },
  INVALID_MEMBERSHIP_PRICE: {
    code: 'invalid-membership-price',
    message: "Something didn't work as expected. Please contact support",
  },
  BOOKING_NO_LONGER_AVAILABLE: {
    code: 'booking-no-longer-available',
    message: "We're sorry. This flight is no longer available, so we're unable to show its details",
  },
  PET_LINKED_TO_ACTIVE_BOOKING: {
    code: 'pet-linked-to-active-booking',
    message: "You can't delete your pet's profile while it has an active booking",
  },
} as const;

export const ADMIN_ERROR_CONSTANTS: Record<string, { code: string; message: string }> = {
  ADMIN_NOT_FOUND: {
    code: 'admin-not-found',
    message: 'Admin not found',
  },
  ADMIN_ID_REQUIRED: {
    code: 'admin-id-required',
    message: 'Admin ID is required',
  },
  WILDDUCK_PASSWORD_REQUIRED_FOR_CREATION: {
    code: 'wildduck-password-required-for-creation',
    message: 'Password is required when creating a new WildDuck email address',
  },
  WILDDUCK_PASSWORD_REQUIRED_FOR_ENABLE: {
    code: 'wildduck-password-required-for-enable',
    message: 'Password is required when enabling WildDuck email for the first time',
  },
  ACCOUNT_NOT_FOUND: {
    code: 'admin-account-not-found',
    message: 'Account not found',
  },
  ACCOUNT_INACTIVE: {
    code: 'admin-account-inactive',
    message: 'Account is inactive. Please reach out Rich to reactivate it',
  },
  ACCOUNT_LOCKED: {
    code: 'admin-account-locked',
    message: 'Account is locked. Try again after the lockout period',
  },
  INVALID_CREDENTIALS: {
    code: 'invalid-admin-credentials',
    message: 'Invalid email or password',
  },
  INVALID_REFRESH_TOKEN: {
    code: 'invalid-refresh-token',
    message: 'Invalid refresh token',
  },
  REFRESH_TOKEN_EXPIRED: {
    code: 'refresh-token-expired',
    message: 'Refresh token expired',
  },
  ADMIN_ACCOUNT_NOT_ACTIVE: {
    code: 'admin-account-not-active',
    message: 'Admin account not active',
  },
  INVALID_EXPIRATION_FORMAT: {
    code: 'invalid-expiration-format',
    message: 'Invalid expiration time format',
  },
  INVALID_EXPIRATION_UNIT: {
    code: 'invalid-expiration-unit',
    message: 'Invalid expiration time unit',
  },
  HELLOZAI_COMPANIES_MISSING: {
    code: 'hellozai-companies-missing',
    message: 'No companies found in HelloZai',
  },
  BANK_ACCOUNT_NOT_FOUND: {
    code: 'bank-account-not-found',
    message: 'Bank account not found',
  },
  PAYMENT_GATEWAY_OPERATION_UNSUPPORTED: {
    code: 'payment-gateway-operation-unsupported',
    message: 'Payment gateway does not support requested operation',
  },
  BOUTIQUE_METHOD_NOT_IMPLEMENTED: {
    code: 'boutique-method-not-implemented',
    message: 'Method not implemented.',
  },
  USER_MEMBERSHIP_NOT_FOUND: {
    code: 'user-membership-not-found',
    message: 'User membership not found',
  },
  INVALID_LEGAL_DOCUMENT_TITLE: {
    code: 'invalid-legal-document-title',
    message: 'Invalid legal document title',
  },
  HOME_CARD_CREATION_FAILED: {
    code: 'homecard-creation-failed',
    message: 'Failed to create homecard',
  },
  PLAN_CARD_NOT_FOUND: {
    code: 'plan-card-not-found',
    message: 'Plan card not found',
  },
  PLAN_CARD_CREATION_FAILED: {
    code: 'plan-card-creation-failed',
    message: 'Failed to create plan card',
  },
  PAYMENT_GATEWAY_PERCENTAGE_NOT_FOUND: {
    code: 'payment-gateway-percentage-not-found',
    message: 'Payment gateway percentage not found',
  },
  DATABASE_NOT_INITIALIZED: {
    code: 'database-not-initialized',
    message: 'Database not initialized',
  },
  ROLE_CREATION_FAILED: {
    code: 'role-creation-failed',
    message: 'Failed to create role',
  },
  ROLE_UPDATE_FAILED: {
    code: 'role-update-failed',
    message: 'Failed to update role',
  },
  USER_NOT_FOUND: {
    code: 'user-not-found',
    message: 'User not found',
  },
  EMAIL_TEMPLATE_UNSUPPORTED: {
    code: 'email-template-unsupported',
    message: "Unsupported template type. Only 'legal' template is supported.",
  },
  LEGAL_TEMPLATE_DATA_REQUIRED: {
    code: 'legal-template-data-required',
    message: 'Legal template requires documentTitle, documentLabel, and userName',
  },
  S3_SIGNED_URL_GENERATION_FAILED: {
    code: 's3-signed-url-generation-failed',
    message: 'Failed to generate signed URL',
  },
  HELLOZAI_TOKEN_MISSING: {
    code: 'hellozai-token-missing',
    message: 'No token received from Hellozai',
  },
  HELLOZAI_TOKEN_FETCH_FAILED: {
    code: 'hellozai-token-fetch-failed',
    message: 'Failed to get Hellozai token',
  },
  MAILBOX_NOT_FOUND: {
    code: 'mailbox-not-found',
    message: 'Mailbox not found',
  },
  TEST_LOGIN_FAILED: {
    code: 'test-login-failed',
    message: 'Login failed during test setup',
  },
  TEST_LOGIN_NO_ACCESS_TOKEN: {
    code: 'test-login-no-access-token',
    message: 'No access token in login response',
  },
  TEST_AUTH_TOKEN_FAILED: {
    code: 'test-auth-token-failed',
    message: 'Failed to get auth token',
  },
  INSUFFICIENT_PERMISSIONS: {
    code: 'insufficient-permissions',
    message: 'Access denied. No permission for feature',
  },
} as const;

export const ZOD_VALIDATION_ERROR_CODE = 'ZodValidationError' as const;

export const COMMON_ERROR_MESSAGES = {
  // Membership
  MEMBERSHIP_ACTIVATION_ALLOWED_NOT_FOUND: 'Membership activation allowed setting not found',
} as const;
