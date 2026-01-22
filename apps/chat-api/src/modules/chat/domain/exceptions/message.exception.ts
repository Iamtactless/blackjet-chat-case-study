import { WsException } from '@nestjs/websockets';

import { WEBSOCKET_ERROR_CODES } from '../constants/error.constants';
import { ERROR_MESSAGE } from '../constants/message.constants';

export class MessageNotFoundException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.MESSAGE_NOT_FOUND,
      message: message ?? ERROR_MESSAGE.MESSAGE_NOT_FOUND,
    });
  }
}

export class EditMessageFailedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.EDIT_MESSAGE_FAILED,
      message: message ?? ERROR_MESSAGE.EDIT_MESSAGE_FAILED,
    });
  }
}

export class UnsendMessageFailedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.UNSEND_MESSAGE_FAILED,
      message: message ?? ERROR_MESSAGE.UNSEND_MESSAGE_FAILED,
    });
  }
}

export class ReadMessageFailedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.READ_MESSAGE_FAILED,
      message: message ?? ERROR_MESSAGE.READ_MESSAGE_FAILED,
    });
  }
}

export class MessageSenderTypeNotFoundException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.MESSAGE_SENDER_TYPE_NOT_FOUND,
      message: message ?? ERROR_MESSAGE.MESSAGE_SENDER_TYPE_NOT_FOUND,
    });
  }
}

export class UserOfflineLongTimeAgoException extends WsException {
  constructor(periodInMinutes?: number) {
    super({
      code: WEBSOCKET_ERROR_CODES.USER_OFFLINE_LONG_TIME_AGO,
      message: `${ERROR_MESSAGE.USER_OFFLINE_LONG_TIME_AGO} ${
        periodInMinutes
          ? `(offline for more than ${periodInMinutes} minutes)`
          : ''
      }`,
    });
  }
}
