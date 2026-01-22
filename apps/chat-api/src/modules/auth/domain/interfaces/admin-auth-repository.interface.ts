import { MainDrizzleTransactionScope } from '@blackjet/database';

export interface AdminWithCredentials {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string | null;
  phone: string | null;
  countryCode: string | null;
  inactiveAt: Date | null;
  failedAttempts: number | null;
  lockoutUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
  roles: string[];
  permissions: Array<{
    featureId: string;
    permission: string;
  }>;
}

export interface IAdminAuthRepository {
  findByEmailWithCredentials(
    email: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminWithCredentials | null>;

  updateFailedAttempts(
    adminId: string,
    failedAttempts: number,
    lockoutUntil: Date | null,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void>;

  resetFailedAttempts(
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void>;
}
