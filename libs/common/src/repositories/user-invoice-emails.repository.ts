import {
  and,
  asc,
  eq,
  isNull,
  MainDrizzleTransactionScope,
  MainSchema,
  sql,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { DatabaseService } from '../services';

export interface IUserInvoiceEmailRepository {
  findMany(
    params: { userId: string },
    tx?: MainDrizzleTransactionScope,
  ): Promise<MainSchema.UserInvoiceEmail[]>;
}

@Injectable()
export class UserInvoiceEmailRepository implements IUserInvoiceEmailRepository {
  private readonly logger = new Logger(UserInvoiceEmailRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findMany(
    params: { userId: string },
    tx?: MainDrizzleTransactionScope,
  ): Promise<MainSchema.UserInvoiceEmail[]> {
    try {
      const db = tx ?? this.db.mainDb!;
      const { userId } = params;
      const results = await db.query.userInvoiceEmails.findMany({
        where: and(
          eq(MainSchema.userInvoiceEmails.userId, userId),
          isNull(MainSchema.userInvoiceEmails.deletedAt),
        ),
        orderBy: [asc(MainSchema.userInvoiceEmails.order)],
      });

      return results;
    } catch (error) {
      this.logger.error('Error finding user invoice emails', { error });
      throw error;
    }
  }

  async upsert(
    params: { userId: string; email: string; order: number },
    tx?: MainDrizzleTransactionScope,
  ): Promise<MainSchema.UserInvoiceEmail> {
    const db = tx ?? this.db.mainDb!;
    const { userId, email, order } = params;
    const [result] = await db
      .insert(MainSchema.userInvoiceEmails)
      .values({ userId, email, order })
      .onConflictDoUpdate({
        target: [
          MainSchema.userInvoiceEmails.userId,
          MainSchema.userInvoiceEmails.email,
          MainSchema.userInvoiceEmails.deletedAt,
        ],
        set: {
          order: sql`excluded.order`,
        },
      })
      .returning();

    return result;
  }
}
