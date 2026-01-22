import { eq, MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { PublicUserLoggedInformation } from '../entities/public-user-logged-information.entity';
import { RepositoryException } from '../errors/repository.error';
import { DatabaseService } from '../services';

export interface IPublicUserLoggedInformationRepository {
  findAllByPublicUserIdentifier(
    publicUserIdentifier: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PublicUserLoggedInformation[]>;
  create(
    payload: PublicUserLoggedInformation,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PublicUserLoggedInformation>;
  update(
    payload: PublicUserLoggedInformation,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PublicUserLoggedInformation>;
}

@Injectable()
export class PublicUserLoggedInformationRepository
  implements IPublicUserLoggedInformationRepository
{
  private readonly logger = new Logger(PublicUserLoggedInformationRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findAllByPublicUserIdentifier(
    publicUserIdentifier: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PublicUserLoggedInformation[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;
      const result = await db?.query.publicUserLoggedInformations.findMany({
        where: eq(schema.publicUserLoggedInformations.publicUserIdentifier, publicUserIdentifier),
      });

      if (!result || result?.length === 0) {
        this.logger.warn(
          `No public user logged information found for identifier: ${publicUserIdentifier}`,
        );
        return [];
      }

      return result?.map(item => PublicUserLoggedInformation.fromDb(item));
    } catch (error) {
      this.logger.warn('Failed to get public user logged information', {
        error,
      });
      throw error;
    }
  }

  async create(
    payload: PublicUserLoggedInformation,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PublicUserLoggedInformation> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;
      const result = await db
        ?.insert(schema.publicUserLoggedInformations)
        .values(payload)
        .returning();

      if (!result || result?.length === 0) {
        this.logger.error('Insert operation returned no result');
        throw new RepositoryException('Failed to create public user logged information');
      }

      this.logger.info('Created public user logged information', {
        publicUserLoggedInformationId: result[0].id,
      });

      return PublicUserLoggedInformation.fromDb(result[0]);
    } catch (error) {
      this.logger.warn('Failed to create public user logged information', {
        error,
      });
      throw error;
    }
  }

  async update(
    payload: PublicUserLoggedInformation,
    tx?: MainDrizzleTransactionScope,
  ): Promise<PublicUserLoggedInformation> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;
      const result = await db
        ?.update(schema.publicUserLoggedInformations)
        .set({
          cookie: payload.cookie,
          platform: payload.platform,
          deviceId: payload.deviceId,
          deviceName: payload.deviceName,
          firebaseDeviceToken: payload.firebaseDeviceToken,
          ipv4: payload.ipv4,
          ipv6: payload.ipv6,
          visitedAt: payload.visitedAt,
          modifiedAt: new Date(),
        })
        .where(
          eq(
            schema.publicUserLoggedInformations.publicUserIdentifier,
            payload.publicUserIdentifier,
          ),
        )
        .returning();

      if (!result || result.length === 0) {
        this.logger.error('Update operation returned no result');
        throw new RepositoryException('Failed to update public user logged information');
      }

      this.logger.info('Updated public user logged information', {
        publicUserLoggedInformationId: result[0].id,
      });

      return PublicUserLoggedInformation.fromDb(result[0]);
    } catch (error) {
      this.logger.warn('Failed to update public user logged information', {
        error,
      });
      throw error;
    }
  }
}
