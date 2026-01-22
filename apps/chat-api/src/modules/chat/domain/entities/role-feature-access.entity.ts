import { MainSchema } from '@blackjet/database';

import {
  PERMISSION,
  Permission,
  SUPERVISOR_PERMISSION,
} from '~/modules/chat/domain/constants/permission.constants';

export class RoleFeatureAccess implements MainSchema.NewRoleFeatureAccess {
  constructor(
    public readonly roleId: string,
    public readonly featureId: string,
    public readonly permission: Permission,
    public readonly assignedAt: Date,
    public readonly createdAt: Date | null,
    public readonly modifiedAt: Date | null,
  ) {}

  static fromDb(data: MainSchema.RoleFeatureAccess): RoleFeatureAccess {
    return new RoleFeatureAccess(
      data.roleId,
      data.featureId,
      data.permission as Permission,
      data.assignedAt,
      data.createdAt,
      data.modifiedAt,
    );
  }

  hasReadPermission(): boolean {
    return (
      this.permission === PERMISSION.READ ||
      this.permission === PERMISSION.WRITE
    );
  }

  hasWritePermission(): boolean {
    return this.permission === PERMISSION.WRITE;
  }

  hasNoPermission(): boolean {
    return this.permission === PERMISSION.NULL;
  }

  isChatSupervisionFeature(): boolean {
    return this.featureId === SUPERVISOR_PERMISSION;
  }

  canSuperviseChats(): boolean {
    return this.isChatSupervisionFeature() && this.hasWritePermission();
  }

  toJSON(): Record<string, unknown> {
    return {
      roleId: this.roleId,
      featureId: this.featureId,
      permission: this.permission,
      assignedAt: this.assignedAt,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}
