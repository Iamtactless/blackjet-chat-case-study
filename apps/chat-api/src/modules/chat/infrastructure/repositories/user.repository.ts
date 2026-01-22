import {
  and,
  eq,
  inArray,
  isNotNull,
  MainDrizzleTransactionScope,
  MainSchema,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { User } from '~/modules/chat/domain/entities/user.entity';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

const { users } = MainSchema;

@Injectable()
export class UserRepository {
  private readonly logger = new Logger(UserRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findById(
    userId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<User | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const result = await db.query.users.findFirst({
        where: eq(users.id, userId),
        with: {
          memberships: true,
        },
      });

      if (!result) {
        return null;
      }

      return User.fromDb(result);
    } catch (error) {
      this.logger.error('Error fetching user from database:', error);
      return null;
    }
  }

  async findUserNamesByIds(userIds: string[]): Promise<Map<string, string>> {
    if (userIds.length === 0) {
      return new Map();
    }

    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const users = await db
        .select({
          id: schema.users.id,
          firstName: schema.users.firstName,
          lastName: schema.users.lastName,
          preferredName: schema.users.preferredName,
        })
        .from(schema.users)
        .where(inArray(schema.users.id, userIds));

      const namesMap = new Map<string, string>();

      for (const user of users) {
        const name =
          user.preferredName ||
          `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
          'User';
        namesMap.set(user.id, name);
      }

      return namesMap;
    } catch (error) {
      this.logger.error('Failed to find user names by IDs', { userIds, error });
      throw error;
    }
  }

  async findDeviceTokensByUserId(
    userId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<string[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const tokens = await db
        .select({
          deviceToken: schema.userLoggedInformation.firebaseDeviceToken,
        })
        .from(schema.userLoggedInformation)
        .where(
          and(
            eq(schema.userLoggedInformation.userId, userId),
            isNotNull(schema.userLoggedInformation.firebaseDeviceToken),
          ),
        );

      // Filter out nulls and return only the device tokens
      return tokens
        .map((t) => t.deviceToken)
        .filter((t): t is string => t !== null);
    } catch (error) {
      this.logger.error(
        'Error fetching user device tokens from database:',
        error,
      );
      throw error;
    }
  }
}
