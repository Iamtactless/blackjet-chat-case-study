import { HttpException, HttpStatus } from '@nestjs/common';

import { COMMON_ERROR_MESSAGES } from '../constants';

export class MembershipActivationAllowedNotFoundException extends HttpException {
  constructor(message: string = COMMON_ERROR_MESSAGES.MEMBERSHIP_ACTIVATION_ALLOWED_NOT_FOUND) {
    super(message, HttpStatus.NOT_FOUND);
  }
}
