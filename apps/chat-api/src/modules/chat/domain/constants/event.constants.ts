export const ADMIN_EMIT_EVENTS = {
  ADMIN_INIT: 'admin_init',
  ADMIN_STATUS_CHANGE: 'admin_status_change',
  GET_ADMIN_SESSION_LIST: 'get_admin_session_list',
  GET_ADMIN_CHAT_HISTORY: 'get_admin_chat_history',
  GET_ADMIN_STATS: 'get_admin_stats',
  GET_AVAILABLE_ADMINS: 'get_available_admins',
  EDIT_USER_NAME: 'edit_user_name',
  ADD_ADMIN_TO_SESSION: 'add_admin_to_session',
  GET_SUPERVISOR_SESSION_LIST: 'get_supervisor_session_list',
} as const;

export const ADMIN_LISTENER_EVENTS = {
  NEW_SESSION_ASSIGNED: 'new_session_assigned',
  SESSION_UNASSIGNED: 'session_unassigned',
  ADMIN_AVAILABILITY_UPDATED: 'admin_availability_updated',
  ADMIN_JOINED: 'admin_joined',
  ADMIN_LEFT: 'admin_left',
  ADMIN_CHAT_HISTORY: 'admin_chat_history',
  SESSION_LIST_UPDATE: 'session_list_update',
  SUPERVISOR_SESSION_LIST_UPDATE: 'supervisor_session_list_update',
  ADMIN_ADDED_TO_SESSION: 'admin_added_to_session',
} as const;

export const USER_EMIT_EVENTS = {
  INITIALIZE_CHAT_PUBLIC: 'initialize_chat_public',
  INITIALIZE_CHAT: 'initialize_chat',
  UPDATE_STATUS: 'update_status',
  GET_MESSAGE_HISTORY: 'get_message_history',
  GET_UNREAD_COUNT: 'get_unread_count',
} as const;

export const USER_LISTENER_EVENTS = {
  SERVICE_OFFLINE: 'service_offline',
  USER_STATUS_CHANGED: 'user_status_changed',
  USER_CHAT_HISTORY: 'user_chat_history',
};

export const SESSION_EMIT_EVENTS = {
  // Message
  SEND_MESSAGE: 'send_message',
  EDIT_MESSAGE: 'edit_message',
  UNSEND_MESSAGE: 'unsend_message',
  MESSAGE_READ: 'message_read',
  MESSAGE_READ_ALL: 'message_read_all',

  // Typing
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',

  // Session
  END_CHAT_SESSION: 'end_chat_session',
  RESPOND_TO_END_CHAT: 'respond_to_end_chat',
  ADMIN_AVAILABILITY: 'admin_availability',
};

export const SESSION_LISTENER_EVENTS = {
  // Message
  MESSAGE_RECEIVED: 'message_received',
  MESSAGE_EDITED: 'message_edited',
  MESSAGE_UNSENT: 'message_unsent',
  MESSAGE_READ: 'messages_read',
  UNREAD_COUNT_UPDATED: 'unread_count_updated',

  // Typing
  USER_TYPING: 'user_typing',
  ADMIN_TYPING: 'admin_typing',

  // Session
  END_CHAT_PROMPT: 'end_chat_prompt',
  END_CHAT_RESPONSE: 'end_chat_response',
  SESSION_CLOSED: 'session_closed',
  USER_NAME_UPDATED: 'user_name_updated',
};

export const UPLOAD_FILE_EMIT_EVENTS = {
  UPLOAD_FILE_CHUNK: 'upload_file_chunk',
  COMPLETE_FILE_UPLOAD: 'complete_file_upload',
};

export const UPLOAD_FILE_LISTENER_EVENTS = {
  FILE_UPLOAD_PROGRESS: 'file_upload_progress',
  FILE_UPLOAD_COMPLETED: 'file_upload_completed',
};

export const SESSION_LIST_UPDATE_TYPE = {
  // Session
  SESSION_ADDED: 'session_added',
  SESSION_UPDATED: 'session_updated',
  SESSION_REMOVED: 'session_removed',
  SESSION_RESTORED: 'session_restored',
  ADMIN_ASSIGNED: 'admin_assigned',
  ADMIN_UNASSIGNED: 'admin_unassigned',
  END_CHAT_INITIATED: 'end_chat_initiated',
  END_CHAT_RESPONDED: 'end_chat_responded',

  // Message
  MESSAGE_RECEIVED: 'message_received',
  MESSAGE_EDITED: 'message_edited',
  MESSAGE_UNSENT: 'message_unsent',
  MESSAGE_READ: 'message_read',
  USER_TYPING: 'user_typing',

  // Presence
  USER_PRESENCE_CHANGED: 'user_presence_changed',
  STATUS_CHANGED: 'status_changed',
  USER_NAME_UPDATED: 'user_name_updated',
} as const;

export type SessionListUpdateType =
  (typeof SESSION_LIST_UPDATE_TYPE)[keyof typeof SESSION_LIST_UPDATE_TYPE];

export const SHUTDOWN_EVENT = 'server_shutdown';
