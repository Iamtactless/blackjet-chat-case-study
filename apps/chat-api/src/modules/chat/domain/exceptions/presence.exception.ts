import { WsException } from '@nestjs/websockets';

import { WEBSOCKET_ERROR_CODES } from '../constants/error.constants';
import { ERROR_MESSAGE } from '../constants/message.constants';

export class PresenceNotFoundException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.PRESENCE_NOT_FOUND,
      message: ERROR_MESSAGE.PRESENCE_NOT_FOUND,
    });
  }
}

export class PresenceOfflineException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.PRESENCE_OFFLINE,
      message: ERROR_MESSAGE.PRESENCE_OFFLINE,
    });
  }
}

export class UpdateUserStatusFailedException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.UPDATE_USER_STATUS_FAILED,
      message: ERROR_MESSAGE.UPDATE_USER_STATUS_FAILED,
    });
  }
}

export class UpdateAdminStatusFailedException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.UPDATE_ADMIN_STATUS_FAILED,
      message: ERROR_MESSAGE.UPDATE_ADMIN_STATUS_FAILED,
    });
  }
}
