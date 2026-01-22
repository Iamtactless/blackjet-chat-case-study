import { Logger } from '@blackjet/logger';
import { Inject, Injectable } from '@nestjs/common';

import { type IAppVariableRepository } from '../../repositories';
import { GetMembershipActivationResponseDto } from '../../dtos';
import { ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME } from '../../constants';
import { MembershipActivationAllowedNotFoundException } from '../../exceptions';

@Injectable()
export class GetMembershipActivationUseCase {
  private readonly logger = new Logger(GetMembershipActivationUseCase.name);

  constructor(
    @Inject('IAppVariableRepository')
    private readonly appVariableRepository: IAppVariableRepository,
  ) {}

  async execute(): Promise<GetMembershipActivationResponseDto> {
    this.logger.info('Fetching membership activation allowed status.');

    const appVariable = await this.appVariableRepository.findByName(
      ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME,
    );

    if (!appVariable) {
      this.logger.warn(`App variable ${ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME} not found.`);
      throw new MembershipActivationAllowedNotFoundException();
    }

    return appVariable;
  }
}
