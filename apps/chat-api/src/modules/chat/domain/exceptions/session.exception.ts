import { WsException } from '@nestjs/websockets';

import { WEBSOCKET_ERROR_CODES } from '../constants/error.constants';
import { ERROR_MESSAGE } from '../constants/message.constants';

export class OutsideWorkingHoursException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.OUTSIDE_WORKING_HOURS,
      message: message ?? ERROR_MESSAGE.OUTSIDE_WORKING_HOURS,
    });
  }
}

export class SessionNotFoundException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.SESSION_NOT_FOUND,
      message: message ?? ERROR_MESSAGE.SESSION_NOT_FOUND,
    });
  }
}

export class PublicUserIdentifierNotFoundException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.PUBLIC_USER_IDENTIFIER_NOT_FOUND,
      message: message ?? ERROR_MESSAGE.PUBLIC_USER_IDENTIFIER_NOT_FOUND,
    });
  }
}

export class PublicUserNameNotFoundException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.PUBLIC_USER_NAME_NOT_FOUND,
      message: message ?? ERROR_MESSAGE.PUBLIC_USER_NAME_NOT_FOUND,
    });
  }
}

export class SessionAlreadyClosedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.SESSION_ALREADY_CLOSED,
      message: message ?? ERROR_MESSAGE.SESSION_ALREADY_CLOSED,
    });
  }
}

export class SessionParticipantNotFoundException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.SESSION_PARTICIPANT_NOT_FOUND,
      message: message ?? ERROR_MESSAGE.SESSION_PARTICIPANT_NOT_FOUND,
    });
  }
}

export class AdminChatHistoryProhibitedException extends WsException {
  constructor(reason: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.ADMIN_CHAT_HISTORY_PROHIBITED_EXCEPTION,
      message: `${ERROR_MESSAGE.ADMIN_CHAT_HISTORY_PROHIBITED_EXCEPTION}, reason: ${reason}`,
    });
  }
}
