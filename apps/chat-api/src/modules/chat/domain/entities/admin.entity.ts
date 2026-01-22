import { MainSchema } from '@blackjet/database';

export class Admin {
  constructor(
    public readonly id: string,
    public readonly firstName: string,
    public readonly lastName: string | null,
    public readonly email: string,
    public readonly phone: string | null,
    public readonly countryCode: string | null,
    public readonly inactiveAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static fromDb(data: MainSchema.Admin): Admin {
    return new Admin(
      data.id,
      data.firstName,
      data.lastName,
      data.email,
      data.phone,
      data.countryCode,
      data.inactiveAt,
      data.createdAt,
      data.updatedAt,
    );
  }

  static create(params: {
    id: string;
    firstName: string;
    lastName?: string | null;
    email: string;
    phone?: string | null;
    countryCode?: string | null;
    inactiveAt?: Date | null;
    createdAt?: Date;
    updatedAt?: Date;
  }): Admin {
    return new Admin(
      params.id,
      params.firstName,
      params.lastName || null,
      params.email,
      params.phone || null,
      params.countryCode || null,
      params.inactiveAt || null,
      params.createdAt || new Date(),
      params.updatedAt || new Date(),
    );
  }

  getFullName(): string {
    if (this.lastName) {
      return `${this.firstName} ${this.lastName}`;
    }
    return this.firstName;
  }

  getDisplayName(): string {
    // For display purposes, we only want the first name
    return this.firstName;
  }

  get name(): string {
    return this.getFullName();
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      phone: this.phone,
      countryCode: this.countryCode,
      inactiveAt: this.inactiveAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
