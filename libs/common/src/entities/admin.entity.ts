import { MainSchema } from '@blackjet/database';

export class Admin implements MainSchema.NewAdmin {
  constructor(
    public readonly id: string,
    public readonly firstName: string,
    public readonly email: string,
    public readonly password: string,
    public readonly lastName?: string | null,
    public readonly phone?: string | null,
    public readonly countryCode?: string | null,
    public readonly failedAttempts?: number | null,
    public readonly lockoutUntil?: Date | null,
    public readonly requestCount?: number | null,
    public readonly inactiveAt?: Date | null,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date,
    public readonly deletedAt?: Date | null,
  ) {}

  static fromDb(data: MainSchema.Admin): Admin {
    return new Admin(
      data.id,
      data.firstName,
      data.email,
      data.password,
      data.lastName || null,
      data.phone || null,
      data.countryCode || null,
      data.failedAttempts || null,
      data.lockoutUntil || null,
      data.requestCount || null,
      data.inactiveAt || null,
      data.createdAt || undefined,
      data.updatedAt || undefined,
      data.deletedAt || null,
    );
  }
}
