import { MainSchema } from '@blackjet/database';

export class User implements MainSchema.NewUser {
  constructor(
    public readonly id: string,
    public readonly fullLegalName: string | null,
    public readonly preferredName: string | null,
    public readonly firstName: string | null,
    public readonly middleName: string | null,
    public readonly lastName: string | null,
    public readonly gender: string | null,
    public readonly email: string | null,
    public readonly phone: string | null,
    public readonly birthday: string | null,
    public readonly isEmailVerified: boolean | null,
    public readonly isPhoneVerified: boolean | null,
    public readonly onboardingToken: string | null,
    public readonly isFirstTimer: boolean | null,
    public readonly accountClosedAt: Date | null,
    public readonly adminDisabledAt: Date | null,
    public readonly createdAt: Date | null,
    public readonly modifiedAt: Date | null,
    public readonly deletedAt: Date | null,
  ) {}

  static fromDb(data: MainSchema.User): User {
    return new User(
      data.id,
      data.fullLegalName,
      data.preferredName,
      data.firstName,
      data.middleName,
      data.lastName,
      data.gender,
      data.email,
      data.phone,
      data.birthday,
      data.isEmailVerified,
      data.isPhoneVerified,
      data.onboardingToken,
      data.isFirstTimer,
      data.accountClosedAt,
      data.adminDisabledAt,
      data.createdAt,
      data.modifiedAt,
      data.deletedAt,
    );
  }

  displayName(): string {
    if (this.preferredName) {
      return this.preferredName;
    }

    const nameParts = [this.firstName, this.middleName, this.lastName].filter(
      Boolean,
    );
    if (nameParts.length > 0) {
      return nameParts.join(' ');
    }

    // Fallback default name
    return `User ${this.id}`;
  }
}
