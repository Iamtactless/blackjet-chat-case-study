import { HttpException } from '@nestjs/common';

import { APPROVED_ERROR_CONSTANTS } from '../constants';

const _approvedErrorCodes = Object.values(APPROVED_ERROR_CONSTANTS).map(error => error.code);

export const isApprovedError = (
  error: Error,
  approvedErrorCodes: string[] = _approvedErrorCodes,
): boolean => {
  if (!(error instanceof HttpException)) {
    return false;
  }
  const errorResponse = error.getResponse();
  if (!(errorResponse instanceof Object && 'error' in errorResponse)) {
    return false;
  }
  return approvedErrorCodes.includes(errorResponse.error as string);
};
