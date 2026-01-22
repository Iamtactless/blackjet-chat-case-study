import { and, eq, MainDrizzleTransactionScope, sql } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SESSION_STATUS } from '../constants';
import { Session } from '../entities';
import { RepositoryException } from '../errors/repository.error';
import { DatabaseService } from '../services';

export interface ISessionRepository {
  findActiveSessionByPublicUserIdentifier(
    publicUserIdentifier: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session | null>;
  updateMetadata(
    sessionId: string,
    metadata: object,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session>;
}

@Injectable()
export class SessionRepository implements ISessionRepository {
  private readonly logger = new Logger(SessionRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findActiveSessionByPublicUserIdentifier(
    publicUserIdentifier: string,
  ): Promise<Session | null> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;
      const result = await db?.query.sessions.findFirst({
        where: and(
          eq(schema.sessions.publicUserIdentifier, publicUserIdentifier),
          eq(schema.sessions.status, SESSION_STATUS.ACTIVE),
        ),
      });

      if (!result) {
        this.logger.warn(
          `No active session found for public user identifier: ${publicUserIdentifier}`,
        );
        return null;
      }

      return Session.fromDb(result);
    } catch (error) {
      this.logger.warn('Failed to get active session by public user identifier', { error });
      throw error;
    }
  }

  async updateMetadata(
    sessionId: string,
    metadata: object,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db
        ?.update(schema.sessions)
        .set({
          metadata: sql`${schema.sessions.metadata} || ${JSON.stringify(metadata)}`,
          modifiedAt: new Date(),
        })
        .where(eq(schema.sessions.id, sessionId))
        .returning();

      if (!result || result.length === 0) {
        this.logger.warn('No session found to update metadata', {
          sessionId,
        });
        throw new RepositoryException('Session not found for metadata update');
      }

      this.logger.debug('Updated session metadata', {
        sessionId,
      });

      return Session.fromDb(result[0]);
    } catch (error) {
      this.logger.error('Failed to update session metadata', {
        sessionId,
        error,
      });
      throw error;
    }
  }
}
