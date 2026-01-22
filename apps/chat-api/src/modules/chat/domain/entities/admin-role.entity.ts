import { MainSchema } from '@blackjet/database';

export class AdminRole implements MainSchema.NewAdminRole {
  constructor(
    public readonly adminId: string,
    public readonly roleId: string,
    public readonly assignedAt: Date,
  ) {}

  static fromDb(data: MainSchema.AdminRole): AdminRole {
    return new AdminRole(data.adminId, data.roleId, data.assignedAt);
  }

  toJSON(): Record<string, unknown> {
    return {
      adminId: this.adminId,
      roleId: this.roleId,
      assignedAt: this.assignedAt,
    };
  }
}
