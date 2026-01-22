import { WsException } from '@nestjs/websockets';

import { WEBSOCKET_ERROR_CODES } from '../constants/error.constants';
import { ERROR_MESSAGE } from '../constants/message.constants';

export class FileValidationFailedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.FILE_VALIDATION_FAILED,
      message: message ?? ERROR_MESSAGE.FILE_VALIDATION_FAILED,
    });
  }
}

export class UploadAlreadyExistsException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.UPLOAD_ALREADY_EXISTS,
      message: message ?? ERROR_MESSAGE.UPLOAD_ALREADY_EXISTS,
    });
  }
}

export class UploadFileFailedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.UPLOAD_FILE_FAILED,
      message: message ?? ERROR_MESSAGE.UPLOAD_FILE_FAILED,
    });
  }
}

export class UploadFileNotCompletedException extends WsException {
  constructor(message?: string) {
    super({
      code: WEBSOCKET_ERROR_CODES.UPLOAD_FILE_NOT_COMPLETED,
      message: message ?? ERROR_MESSAGE.UPLOAD_FILE_NOT_COMPLETED,
    });
  }
}
