import { WsException } from '@nestjs/websockets';

import { WEBSOCKET_ERROR_CODES } from '../constants/error.constants';
import { ERROR_MESSAGE } from '../constants/message.constants';

export class AdminIdMissingException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.ADMIN_ID_MISSING,
      message: ERROR_MESSAGE.ADMIN_ID_MISSING,
    });
  }
}

export class AdminNotFoundException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.ADMIN_NOT_FOUND,
      message: ERROR_MESSAGE.ADMIN_NOT_FOUND,
    });
  }
}

export class InsufficientPermissionsException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.INSUFFICIENT_PERMISSIONS,
      message: ERROR_MESSAGE.PERMISSION_ERROR,
    });
  }
}

export class NoAdminAvailableException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.NO_ADMIN_AVAILABLE,
      message: message ?? ERROR_MESSAGE.NO_ADMIN_AVAILABLE,
    });
  }
}

export class AdminAlreadyAssignedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.ADMIN_ALREADY_ASSIGNED,
      message: message ?? ERROR_MESSAGE.ADMIN_ALREADY_ASSIGNED,
    });
  }
}

export class AdminIsSupervisorException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.ADMIN_IS_SUPERVISOR,
      message: ERROR_MESSAGE.ADMIN_IS_SUPERVISOR,
    });
  }
}
