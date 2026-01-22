import { HttpStatus } from '@nestjs/common';

import { AppException } from './base.error';

export interface RepositoryErrorMeta extends Record<string, unknown> {
  query?: string;
  params?: unknown;
  payload?: unknown;
}

export class RepositoryException extends AppException {
  constructor(message: string, meta: RepositoryErrorMeta = {}, cause?: unknown) {
    super(message, {
      code: 'REPOSITORY_ERROR',
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      meta,
      cause,
    });
  }
}
