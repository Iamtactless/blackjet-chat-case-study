import { MainSchema } from '@blackjet/database';

import { CURRENT_PHASE_ID, CurrentPhaseId } from '../constants';

export class CurrentPhase implements MainSchema.NewCurrentPhase {
  constructor(
    public readonly id: string,
    public readonly status: CurrentPhaseId,
    public readonly createdAt: Date | null,
    public readonly deletedAt: Date | null,
  ) {}

  static fromDb(currentPhase: MainSchema.CurrentPhase): CurrentPhase {
    return new CurrentPhase(
      currentPhase.id,
      currentPhase.status as CurrentPhaseId,
      currentPhase.createdAt,
      currentPhase.deletedAt,
    );
  }

  isPreOrder(): boolean {
    return this.status === CURRENT_PHASE_ID.PREORDER;
  }

  isNormal(): boolean {
    return this.status === CURRENT_PHASE_ID.NORMAL;
  }
}
