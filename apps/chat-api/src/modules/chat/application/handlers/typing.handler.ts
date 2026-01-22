import { UserType } from '@blackjet/auth';
import { Injectable } from '@nestjs/common';

import { UserTypingUseCase } from '../use-cases/user-typing/user-typing.use-case';
import {
  TypingRequestDto,
  TypingResponseDto,
} from '../../presentation/dtos/typing.dto';

@Injectable()
export class TypingHandler {
  constructor(private readonly userTypingUseCase: UserTypingUseCase) {}

  async userTyping(
    payload: TypingRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<TypingResponseDto> {
    return this.userTypingUseCase.execute(payload, userId, userType);
  }
}
