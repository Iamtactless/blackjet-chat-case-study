export const SUCCESS_MESSAGE = {
  ADMIN_INITIATED: 'Admin initiated successfully',

  // Session
  END_CHAT_PROMPT:
    'The support agent has marked this chat as resolved. Would you like to end this chat session?',
  END_CHAT_AUTO_CLOSE_WARNING:
    'This chat will be automatically closed in 7 days if no response is received.',

  // Push notification
  PUSH_NOTIFICATION_TITLE: 'New message from',
};

export const ERROR_MESSAGE = {
  // Server
  INTERNAL_SERVER_ERROR: 'An internal server error occurred',
  VALIDATION_ERROR: 'Validation error occurred',
  AUTHENTICATION_ERROR: 'Authentication failed',
  PERMISSION_ERROR: 'Insufficient permissions',
  RATE_LIMIT_EXCEEDED: 'Rate limit exceeded',
  TIMEOUT_ERROR: 'The operation timed out',

  // Admin
  ADMIN_ID_MISSING: 'Admin ID is missing in the request',
  ADMIN_NOT_FOUND: 'Admin not found',
  NO_ADMIN_AVAILABLE: 'No admin is currently available',
  ADMIN_ALREADY_ASSIGNED: 'Admin is already assigned to this session',
  ADMIN_IS_SUPERVISOR: 'Supervisors cannot be assigned to chat sessions',

  // Public user
  PUBLIC_USER_IDENTIFIER_REQUIRED: 'Public user identifier is required',

  // Presence
  PRESENCE_NOT_FOUND: 'Presence information not found for the user',
  PRESENCE_OFFLINE: 'User is currently offline',
  UPDATE_USER_STATUS_FAILED: 'Failed to update user status',
  UPDATE_ADMIN_STATUS_FAILED: 'Failed to update admin status',

  // Session
  OUTSIDE_WORKING_HOURS: 'Service is currently offline (outside working hours)',
  SESSION_NOT_FOUND: 'Chat session not found',
  SESSION_PARTICIPANT_NOT_FOUND: 'Session participant not found',
  SESSION_ALREADY_CLOSED: 'Chat session is already closed',
  PUBLIC_USER_IDENTIFIER_NOT_FOUND:
    'Session does not have a public user identifier',
  PUBLIC_USER_NAME_NOT_FOUND: 'Session does not have a public user name',
  ADMIN_CHAT_HISTORY_PROHIBITED_EXCEPTION:
    'Admin is not allowed to view chat history',

  // Message
  MESSAGE_NOT_FOUND: 'Message not found',
  EDIT_MESSAGE_FAILED: 'Failed to edit the message',
  UNAUTHORIZED_MESSAGE_EDIT: 'You are not authorized to edit this message',
  MESSAGE_EDIT_WINDOW_EXPIRED:
    'The time window to edit this message has expired',
  UNSEND_MESSAGE_FAILED: 'Failed to unsend the message',
  READ_MESSAGE_FAILED: 'Failed to mark message as read',
  MESSAGE_SENDER_TYPE_NOT_FOUND:
    'Unable to determine the sender type of the message',

  // User
  USER_ONLY_ALLOWED:
    'Only public users and authenticated users are allowed to perform this action',
  USER_OFFLINE_LONG_TIME_AGO: 'User has been offline for an extended period',

  // Upload
  FILE_VALIDATION_FAILED: 'File validation failed',
  UPLOAD_ALREADY_EXISTS: 'An upload with the same identifier already exists',
  UPLOAD_FILE_FAILED: 'Failed to upload the file',
  UPLOAD_FILE_NOT_COMPLETED: 'File upload is not completed',
};

export const OFFLINE_MESSAGE = {
  WITHIN_WORKING_HOURS:
    "We're currently offline, but don't worry! Our team will be here for you soon.",
  OUTSIDE_WORKING_HOURS:
    "We're currently offline, but don't worry! Our team is here for you from {{WORKING_START_TIME}} to {{WORKING_END_TIME}}, every day.",
};
