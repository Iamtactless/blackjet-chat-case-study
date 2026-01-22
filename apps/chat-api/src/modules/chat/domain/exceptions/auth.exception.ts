import { WsException } from '@nestjs/websockets';

import { WEBSOCKET_ERROR_CODES } from '../constants/error.constants';
import { ERROR_MESSAGE } from '../constants/message.constants';

export class PublicUserIdentifierRequiredException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.AUTHENTICATION_ERROR,
      message: ERROR_MESSAGE.PUBLIC_USER_IDENTIFIER_REQUIRED,
    });
  }
}

export class AuthenticationFailedException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.UNAUTHORIZED,
      message: ERROR_MESSAGE.AUTHENTICATION_ERROR,
    });
  }
}

export class UserOnlyException extends WsException {
  constructor() {
    super({
      code: WEBSOCKET_ERROR_CODES.USER_ONLY_ALLOWED,
      message: ERROR_MESSAGE.USER_ONLY_ALLOWED,
    });
  }
}
