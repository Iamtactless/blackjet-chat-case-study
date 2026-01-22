import { Logger } from '@blackjet/logger';
import { Inject, Injectable } from '@nestjs/common';

import { CurrentPhase } from '../../entities/current-phase.entity';
import type { ICurrentPhaseRepository } from '../../repositories/current-phase.repository';

@Injectable()
export class GetCurrentPhaseUseCase {
  private readonly logger = new Logger(GetCurrentPhaseUseCase.name);

  constructor(
    @Inject('ICurrentPhaseRepository')
    private readonly currentPhaseRepository: ICurrentPhaseRepository,
  ) {}

  async execute(): Promise<CurrentPhase> {
    const currentPhases = await this.currentPhaseRepository.find();

    if (!currentPhases) {
      this.logger.error(`Current phase not found`);
      throw new Error('Current phase not found');
    }

    return currentPhases;
  }
}
