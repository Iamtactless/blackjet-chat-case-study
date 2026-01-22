import { UserType } from '@blackjet/auth';
import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  inArray,
  isNull,
  MainDrizzleTransactionScope,
  MainSchema,
  SQL,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { ParticipantQueryResult } from '../../domain/types/broadcast-session.type';
import { AdminParticipantRow } from '../../domain/types/session-list.type';

import {
  SESSION_PARTICIPANT_LEFT_REASONS,
  SESSION_PARTICIPANT_ROLES,
  SESSION_PARTICIPANT_STATUS,
  SESSION_STATUS,
  SessionParticipantLeftReason,
  SessionParticipantRole,
  SessionParticipantStatus,
} from '~/modules/chat/domain/constants/chat.constants';
import { SessionParticipant } from '~/modules/chat/domain/entities/session-participant.entity';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class SessionParticipantRepository {
  private readonly logger = new Logger(SessionParticipantRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findByUserId(
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const [result] = await db
        .select({
          ...getTableColumns(schema.sessionParticipants),
        })
        .from(schema.sessions)
        .leftJoin(
          schema.sessionParticipants,
          eq(schema.sessionParticipants.sessionId, schema.sessions.id),
        )
        .where(
          and(
            ...this.userTypeConditions(userId, userType),
            eq(schema.sessions.status, SESSION_STATUS.ACTIVE),
            isNull(schema.sessions.deletedAt),
          ),
        )
        .orderBy(desc(schema.sessionParticipants.createdAt))
        .limit(1);

      if (!result) {
        this.logger.debug('No session participant found by user ID', {
          userId,
        });
        return null;
      }

      this.logger.debug('Found session participant by user ID', {
        userId,
      });

      return SessionParticipant.fromDb(result as MainSchema.SessionParticipant);
    } catch (error) {
      this.logger.error('Failed to find session participant by user ID', {
        userId,
        error,
      });
      throw error;
    }
  }

  async findUserBySessionId(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db.query.sessionParticipants.findFirst({
        where: and(
          eq(schema.sessionParticipants.sessionId, sessionId),
          eq(
            schema.sessionParticipants.role,
            SESSION_PARTICIPANT_ROLES.CUSTOMER,
          ),
        ),
      });

      if (!result) {
        this.logger.warn('No session participant found by session ID', {
          sessionId,
        });
        return null;
      }

      this.logger.debug('Found session participants by session ID', {
        sessionId,
        result,
      });

      return result;
    } catch (error) {
      this.logger.error('Failed to find session participants by session ID', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async findBySessionId(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const results = await db.query.sessionParticipants.findMany({
        where: and(eq(schema.sessionParticipants.sessionId, sessionId)),
      });

      this.logger.debug('Found session participants by session ID', {
        sessionId,
        count: results.length,
      });

      return results;
    } catch (error) {
      this.logger.error('Failed to find session participants by session ID', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async findBySessionAndUser(
    sessionId: string,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db.query.sessionParticipants.findFirst({
        where: and(
          eq(schema.sessionParticipants.sessionId, sessionId),
          ...this.userTypeConditions(userId, userType),
        ),
      });

      if (!result) {
        this.logger.debug('No session participant found by session and user', {
          sessionId,
          userId,
        });
        return null;
      }

      this.logger.debug('Found session participant by session and user', {
        sessionId,
        userId,
      });

      return SessionParticipant.fromDb(result);
    } catch (error) {
      this.logger.error(
        'Failed to find session participant by session and user',
        {
          sessionId,
          userId,
          error,
        },
      );
      throw error;
    }
  }

  async findAdminsBySessionId(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const results = await db.query.sessionParticipants.findMany({
        where: and(
          eq(schema.sessionParticipants.sessionId, sessionId),
          eq(schema.sessionParticipants.role, SESSION_PARTICIPANT_ROLES.ADMIN),
          eq(
            schema.sessionParticipants.status,
            SESSION_PARTICIPANT_STATUS.ONLINE,
          ),
          eq(schema.sessionParticipants.isCurrentlyAssigned, true),
        ),
      });

      this.logger.debug('Found session participants by session ID', {
        sessionId,
        count: results.length,
      });

      return results.map((result) => SessionParticipant.fromDb(result));
    } catch (error) {
      this.logger.error('Failed to find session participants by session ID', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async countAdminsBySessionId(sessionId: string): Promise<number> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const [result] = await db
        .select({
          count: count(),
        })
        .from(schema.sessionParticipants)
        .where(
          and(
            eq(schema.sessionParticipants.sessionId, sessionId),
            eq(
              schema.sessionParticipants.role,
              SESSION_PARTICIPANT_ROLES.ADMIN,
            ),
            eq(schema.sessionParticipants.isCurrentlyAssigned, true),
          ),
        );

      this.logger.debug('Counted admins by session ID', {
        sessionId,
        count: result.count,
      });

      return result.count;
    } catch (error) {
      this.logger.error('Failed to count admins by session ID', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async findParticipantForBroadcast(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<ParticipantQueryResult[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db
        .select({
          oduserId: schema.sessionParticipants.userId,
          adminId: schema.sessionParticipants.adminId,
          role: schema.sessionParticipants.role,
          status: schema.sessionParticipants.status,
          lastSeenAt: schema.sessionParticipants.lastSeenAt,
          unreadCount: schema.sessionParticipants.unreadCount,
          adminFirstName: schema.admins.firstName,
          adminLastName: schema.admins.lastName,
          adminEmail: schema.admins.email,
        })
        .from(schema.sessionParticipants)
        .leftJoin(
          schema.admins,
          eq(schema.sessionParticipants.adminId, schema.admins.id),
        )
        .where(
          and(
            eq(schema.sessionParticipants.sessionId, sessionId),
            // Only fetch currently assigned participants
            eq(schema.sessionParticipants.isCurrentlyAssigned, true),
          ),
        );

      this.logger.debug('Found participant for broadcast', {
        sessionId,
        count: result.length,
      });

      return result;
    } catch (error) {
      this.logger.error('Failed to find participant for broadcast', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async findExistingAdminParticipant(
    sessionId: string,
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db.query.sessionParticipants.findFirst({
        where: and(
          eq(schema.sessionParticipants.sessionId, sessionId),
          eq(schema.sessionParticipants.adminId, adminId),
        ),
      });

      return result ? SessionParticipant.fromDb(result) : null;
    } catch (error) {
      this.logger.error('Failed to find existing admin participant', {
        sessionId,
        adminId,
        error,
      });
      throw error;
    }
  }

  async findAdminParticipants(
    sessionIds: string[],
    tx?: MainDrizzleTransactionScope,
  ) {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const rows = await db
        .select({
          sessionId: schema.sessionParticipants.sessionId,
          adminId: schema.sessionParticipants.adminId,
          firstName: schema.admins.firstName,
          lastName: schema.admins.lastName,
          email: schema.admins.email,
          joinedAt: schema.sessionParticipants.joinedAt,
        })
        .from(schema.sessionParticipants)
        .innerJoin(
          schema.admins,
          eq(schema.sessionParticipants.adminId, schema.admins.id),
        )
        .where(
          and(
            inArray(schema.sessionParticipants.sessionId, sessionIds),
            eq(schema.sessionParticipants.isCurrentlyAssigned, true),
          ),
        )
        .orderBy(desc(schema.sessionParticipants.joinedAt));

      return rows;
    } catch (error) {
      this.logger.error('Failed to find admin participants', {
        sessionIds,
        error,
      });
      throw error;
    }
  }

  async reassignAdmin(
    sessionId: string,
    adminId: string,
    socketId: string | null,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant> {
    const db = tx ?? this.db.mainDb;
    const schema = this.db.schema;
    const now = new Date();

    const [result] = await db
      .update(schema.sessionParticipants)
      .set({
        isCurrentlyAssigned: true,
        status: SESSION_PARTICIPANT_STATUS.ONLINE,
        socketId,
        joinedAt: now, // Reset joinedAt for new assignment period
        lastSeenAt: now,
        modifiedAt: now,
        unreadCount: 0, // Reset for new assignment
        messagesHandled: 0,
        firstResponseAt: null,
      })
      .where(
        and(
          eq(schema.sessionParticipants.sessionId, sessionId),
          eq(schema.sessionParticipants.adminId, adminId),
        ),
      )
      .returning();

    return SessionParticipant.fromDb(result);
  }

  async upsert(
    payload: SessionParticipant,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionParticipant> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const existingParticipant = await this.findBySessionAndUser(
        payload.sessionId,
        payload.userId || payload.publicUserIdentifier || payload.adminId!,
        payload.userId
          ? 'user'
          : payload.publicUserIdentifier
          ? 'public'
          : 'admin',
      );
      if (existingParticipant) {
        this.logger.info(
          'Session participant already exists, skipping upsert',
          {
            participant: payload,
          },
        );

        const updated = await this.updateUserPresence(
          {
            userId:
              payload.userId ||
              payload.publicUserIdentifier ||
              payload.adminId!,
            userType: payload.userId
              ? 'user'
              : payload.publicUserIdentifier
              ? 'public'
              : 'admin',
            status: payload.status,
            socketId: payload.socketId || '',
            role: payload.role,
            // For admin, update all sessions they are part of
            sessionId: !payload.adminId ? payload.sessionId : undefined,
          },
          tx,
        );

        this.logger.info('Updated existing session participant during upsert', {
          participant: updated,
        });

        return SessionParticipant.fromDb(existingParticipant);
      }

      const [result] = await db
        .insert(schema.sessionParticipants)
        .values(payload)
        .returning();

      this.logger.info('Created session participant', {
        participant: payload,
      });

      return SessionParticipant.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to upsert session participant', {
        participant: payload,
        error,
      });
      throw error;
    }
  }

  async updateUserPresence(
    params: {
      userId: string;
      userType: UserType;
      status: SessionParticipantStatus;
      socketId: string | null;
      role: SessionParticipantRole;
      leftAt?: Date | null;
      sessionId?: string;
      leftReason?: SessionParticipantLeftReason | null;
      isCurrentlyAssigned?: boolean;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const now = new Date();
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      this.logger.debug('Updating presence for session participant', {
        params,
      });

      await db
        .update(schema.sessionParticipants)
        .set({
          status: params.status,
          socketId: params.socketId,
          role: params.role,
          leftAt: params.leftAt,
          lastSeenAt: now,
          modifiedAt: now,
          leftReason: params.leftReason,
          isCurrentlyAssigned: params.isCurrentlyAssigned,
        })
        .where(
          and(
            ...this.userTypeConditions(params.userId, params.userType),
            params.sessionId
              ? eq(schema.sessionParticipants.sessionId, params.sessionId)
              : undefined,
          ),
        );

      this.logger.debug('Updated presence for session participant', {
        userId: params.userId,
        status: params.status,
      });
    } catch (error) {
      this.logger.error('Failed to update presence for session participant', {
        userId: params.userId,
        status: params.status,
        error,
      });
      throw error;
    }
  }

  async updateLastRead(
    params: {
      sessionId: string;
      userId: string;
      userType: UserType;
      messageId: string;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const now = new Date();
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      await db
        .update(schema.sessionParticipants)
        .set({
          lastReadAt: now,
          lastReadMessageId: params.messageId,
          modifiedAt: now,
        })
        .where(
          and(
            ...this.userTypeConditions(params.userId, params.userType),
            eq(schema.sessionParticipants.sessionId, params.sessionId),
          ),
        );

      this.logger.info(
        'Updated the last read timestamp and last read meessage ID successfully',
        {
          params,
        },
      );
    } catch (error) {
      this.logger.error(
        'Failed to update last read of the session participant',
        {
          params,
        },
      );
      throw error;
    }
  }

  async resetUnreadCount(
    params: {
      sessionId: string;
      userId: string;
      userType: UserType;
    },
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const now = new Date();
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      await db
        .update(schema.sessionParticipants)
        .set({
          unreadCount: 0,
          lastReadAt: now,
          modifiedAt: now,
        })
        .where(
          and(
            ...this.userTypeConditions(params.userId, params.userType),
            eq(schema.sessionParticipants.sessionId, params.sessionId),
          ),
        );

      this.logger.info(
        'Reset unread count for session participant successfully',
        {
          params,
        },
      );
    } catch (error) {
      this.logger.error(
        'Failed to reset unread count for the session participant',
        {
          params,
        },
      );
      throw error;
    }
  }

  async removeAdminFromSessions(
    adminId: string,
    sessionIds: string[],
    leftReason: SessionParticipantLeftReason = SESSION_PARTICIPANT_LEFT_REASONS.DISCONNECTED,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;
      const now = new Date();

      await db
        .update(schema.sessionParticipants)
        .set({
          isCurrentlyAssigned: false,
          leftAt: now,
          leftReason: leftReason,
          status: SESSION_PARTICIPANT_STATUS.OFFLINE,
          socketId: null,
          modifiedAt: now,
        })
        .where(
          and(
            eq(schema.sessionParticipants.adminId, adminId),
            inArray(schema.sessionParticipants.sessionId, sessionIds),
            eq(schema.sessionParticipants.isCurrentlyAssigned, true), // Only update currently assigned
          ),
        );

      this.logger.debug('Removed admin from sessions', {
        adminId,
        sessionIds,
      });
    } catch (error) {
      this.logger.error('Failed to remove admin from sessions', {
        adminId,
        sessionIds,
        error,
      });
      throw error;
    }
  }

  private userTypeConditions(
    userId: string,
    userType: UserType,
  ): SQL<unknown>[] {
    const schema = this.db.schema;
    const conditions: SQL<unknown>[] = [];

    switch (userType) {
      case 'user':
        conditions.push(eq(schema.sessionParticipants.userId, userId));
        conditions.push(
          eq(
            schema.sessionParticipants.role,
            SESSION_PARTICIPANT_ROLES.CUSTOMER,
          ),
        );
        break;
      case 'admin':
        conditions.push(eq(schema.sessionParticipants.adminId, userId));
        conditions.push(
          eq(schema.sessionParticipants.role, SESSION_PARTICIPANT_ROLES.ADMIN),
        );
        break;
      case 'public':
        conditions.push(
          eq(schema.sessionParticipants.publicUserIdentifier, userId),
        );
        conditions.push(
          eq(
            schema.sessionParticipants.role,
            SESSION_PARTICIPANT_ROLES.CUSTOMER,
          ),
        );
        break;
    }

    return conditions;
  }
}
