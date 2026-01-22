import { UserType } from '@blackjet/auth';
import {
  aliasedTable,
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gt,
  gte,
  ilike,
  inArray,
  isNotNull,
  isNull,
  lt,
  MainDrizzleTransactionScope,
  or,
  SQL,
  sql,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  DEFAULT_PAGINATION,
  GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER,
  GET_ADMIN_SESSION_LIST_SORT_BY,
  GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS,
  GET_SUPERVISOR_SESSION_LIST_SORT_BY,
  GetAdminSessionListAssignmentFilter,
  GetAdminSessionListSortBy,
  GetSupervisorSessionListAssignmentStatus,
  GetSupervisorSessionListSortBy,
  SESSION_PARTICIPANT_ROLES,
  SESSION_STATUS,
  SessionStatus,
  SORT_DIRECTION,
} from '../../domain/constants/chat.constants';
import { SessionQueryResult } from '../../domain/types/broadcast-session.type';
import { GetAdminSessionListRequestDto } from '../../presentation/dtos/get-admin-session-list.dto';
import {
  SessionListRow,
  SupervisorSessionListRow,
} from '../../domain/types/session-list.type';
import { GetSupervisorSessionListRequestDto } from '../../presentation/dtos/get-supervisor-session-list.dto';

import { Session } from '~/modules/chat/domain/entities/session.entity';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';
import { daysAgoUtc } from '~/shared/utils/date';

@Injectable()
export class SessionRepository {
  private readonly logger = new Logger(SessionRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findById(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db.query.sessions.findFirst({
        where: and(
          eq(schema.sessions.id, sessionId),
          isNull(schema.sessions.deletedAt),
        ),
        with: { participants: true },
      });

      if (!result) {
        this.logger.debug('Session not found by ID', { sessionId });
        return null;
      }

      this.logger.debug('Found session by ID', { sessionId });

      return Session.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to find session by ID', { sessionId, error });
      throw error;
    }
  }

  async findUnassignedSessionsWithUnreadMessages(
    tx?: MainDrizzleTransactionScope,
  ): Promise<
    Array<Session & { latestMessageAt: Date; unreadMessageCount: number }>
  > {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const results = await db
        .select({
          ...getTableColumns(schema.sessions),
          latestMessageAt: schema.sessions.lastMessageAt,
          unreadMessageCount: schema.sessions.customerUnreadCount,
        })
        .from(schema.sessions)
        .where(
          and(
            isNull(schema.sessions.deletedAt),
            eq(schema.sessions.status, 'ACTIVE'),
            // No currently assigned admins (denormalized count)
            eq(schema.sessions.assignedAdminCount, 0),
            // Has unread messages from customer (denormalized count)
            sql`${schema.sessions.customerUnreadCount} > 0`,
            // Has at least one message
            isNotNull(schema.sessions.lastMessageAt),
          ),
        )
        .orderBy(desc(schema.sessions.lastMessageAt));

      this.logger.debug('Fetched unassigned sessions with unread messages', {
        count: results.length,
      });

      return results.map((result) => {
        const session = Session.fromDb(result);
        return Object.assign(session, {
          latestMessageAt: result.latestMessageAt!,
          unreadMessageCount: result.unreadMessageCount,
        });
      });
    } catch (error) {
      this.logger.error(
        'Failed to fetch unassigned sessions with unread messages',
        {
          error,
        },
      );
      throw error;
    }
  }

  async findByPubicUserIdentifier(
    publicUserIdentifier: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db.query.sessions.findFirst({
        where: and(
          eq(schema.sessions.publicUserIdentifier, publicUserIdentifier),
          eq(schema.sessions.status, SESSION_STATUS.ACTIVE),
          isNull(schema.sessions.deletedAt),
        ),
      });

      if (!result) {
        return null;
      }

      this.logger.debug('Found session by public user identifier', {
        publicUserIdentifier,
        sessionId: result.id,
      });

      return Session.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to find session by public user identifier', {
        publicUserIdentifier,
        error,
      });
      throw error;
    }
  }

  async findByUserId(
    userId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db.query.sessions.findFirst({
        where: and(
          eq(schema.sessions.createdByUserId, userId),
          eq(schema.sessions.status, 'ACTIVE'),
          isNull(schema.sessions.deletedAt),
        ),
      });

      if (!result) {
        return null;
      }

      this.logger.debug('Found session by user ID', {
        userId,
        sessionId: result.id,
      });

      return Session.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to find session by user ID', {
        userId,
        error,
      });
      throw error;
    }
  }

  async findSessionsByAdminId(
    adminId: string,
    { isCurrentlyAssigned }: { isCurrentlyAssigned?: boolean } = {},
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session[] | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db
        .select()
        .from(schema.sessions)
        .leftJoin(
          schema.sessionParticipants,
          eq(schema.sessions.id, schema.sessionParticipants.sessionId),
        )
        .where(
          and(
            eq(schema.sessionParticipants.adminId, adminId),
            eq(schema.sessions.status, SESSION_STATUS.ACTIVE),
            isNull(schema.sessions.deletedAt),
            isCurrentlyAssigned
              ? eq(schema.sessionParticipants.isCurrentlyAssigned, true)
              : undefined,
          ),
        );

      if (result.length === 0) {
        this.logger.warn('No sessions found for admin ID', { adminId });
        return null;
      }

      this.logger.debug('Found session by admin ID', {
        adminId,
        sessionIds: result.map((r) => r.sessions.id),
      });

      return result.map((r) => Session.fromDb(r.sessions));
    } catch (error) {
      this.logger.error('Failed to find session by admin ID', {
        adminId,
        error,
      });
      throw error;
    }
  }

  async findAllActiveSessions(): Promise<Session[]> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const results = await db.query.sessions.findMany({
        where: and(
          eq(schema.sessions.status, SESSION_STATUS.ACTIVE),
          isNull(schema.sessions.deletedAt),
        ),
      });

      this.logger.debug('Fetched all active sessions', {
        count: results.length,
      });

      return results.map((r) => Session.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to fetch all active sessions', { error });
      throw error;
    }
  }

  async findInactiveSessions(inactivityMinutes: number): Promise<Session[]> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const cutoffTime = new Date(Date.now() - inactivityMinutes * 60 * 1000);

      const results = await db.query.sessions.findMany({
        where: and(
          eq(schema.sessions.status, SESSION_STATUS.ACTIVE),
          isNull(schema.sessions.deletedAt),
          lt(schema.sessions.lastActivityAt, cutoffTime),
        ),
      });

      this.logger.debug('Fetched inactive sessions', {
        inactivityMinutes,
        cutoffTime,
        count: results.length,
      });

      return results.map((r) => Session.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to fetch inactive sessions', {
        error,
        inactivityMinutes,
      });
      throw error;
    }
  }

  async create(
    payload: Session,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const [result] = await db
        .insert(schema.sessions)
        .values(payload)
        .returning();

      this.logger.debug('Created session', {
        session: payload,
      });

      return Session.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to create session', {
        session: payload,
        error,
      });
      throw error;
    }
  }

  async update(
    payload: Session,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Session> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const [result] = await db
        .update(schema.sessions)
        .set(payload)
        .where(eq(schema.sessions.id, payload.id))
        .returning();

      this.logger.debug('Updated session', {
        sessionId: payload.id,
      });

      return Session.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to update session', {
        session: payload,
        error,
      });
      throw error;
    }
  }

  async updateLastActivity(
    sessionIds: string[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    try {
      const now = new Date();
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const result = await db
        .update(schema.sessions)
        .set({ lastActivityAt: now, modifiedAt: now })
        .where(inArray(schema.sessions.id, sessionIds));

      this.logger.debug('Updated session last activity', {
        sessionIds,
        lastActivity: now,
      });
    } catch (error) {
      this.logger.error('Failed to update session last activity', {
        sessionIds,
        error,
      });
      throw error;
    }
  }

  async findSessionForBroadcast(
    sessionId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<SessionQueryResult | null> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const latestUserLoggedInfo = db
        .select({
          id: schema.userLoggedInformation.id,
          userId: schema.userLoggedInformation.userId,
          platform: schema.userLoggedInformation.platform,
          deviceId: schema.userLoggedInformation.deviceId,
          deviceName: schema.userLoggedInformation.deviceName,
          // Use row_number to get the latest login per user
          rowNum: sql<number>`ROW_NUMBER() OVER (
              PARTITION BY ${schema.userLoggedInformation.userId}
              ORDER BY ${schema.userLoggedInformation.loginAt} DESC NULLS LAST
            )`.as('row_num'),
        })
        .from(schema.userLoggedInformation)
        .as('latest_user_logged_info');

      const result = await db
        .select({
          sessionId: schema.sessions.id,
          status: schema.sessions.status,
          createdAt: schema.sessions.createdAt,
          lastActivityAt: schema.sessions.lastActivityAt,
          isPublicUser: schema.sessions.isPublicUser,
          publicUserName: schema.sessions.publicUserName,
          publicUserIdentifier: schema.sessions.publicUserIdentifier,
          metadata: schema.sessions.metadata,
          totalMessages: schema.sessions.totalMessages,
          lastMessageId: schema.sessions.lastMessageId,
          lastMessageAt: schema.sessions.lastMessageAt,
          lastMessagePreview: schema.sessions.lastMessagePreview,
          lastMessageSenderType: schema.sessions.lastMessageSenderType,
          lastMessageSenderName: schema.sessions.lastMessageSenderName,
          userId: schema.users.id,
          userEmail: schema.users.email,
          userFirstName: schema.users.firstName,
          userMiddleName: schema.users.middleName,
          userLastName: schema.users.lastName,
          userPreferredName: schema.users.preferredName,
          userFullLegalName: schema.users.fullLegalName,
          userMembershipId: schema.userMemberships.id,
          membershipActivationDate: schema.userMemberships.activationDate,
          membershipEndedAt: schema.userMemberships.endedAt,
          membershipNextRenewalDate: schema.userMemberships.nextRenewalDate,
          membershipName: schema.memberships.name,
          membershipAdminDisabledAt: schema.memberships.adminDisabledAt,
          devicePlatform: latestUserLoggedInfo.platform,
          deviceId: latestUserLoggedInfo.deviceId,
          deviceName: latestUserLoggedInfo.deviceName,
        })
        .from(schema.sessions)
        .leftJoin(
          schema.users,
          eq(schema.sessions.createdByUserId, schema.users.id),
        )
        .leftJoin(
          schema.userMemberships,
          and(
            eq(schema.userMemberships.userId, schema.users.id),
            isNull(schema.userMemberships.endedAt),
          ),
        )
        .leftJoin(
          schema.memberships,
          eq(schema.memberships.id, schema.userMemberships.membershipId),
        )
        .leftJoin(
          latestUserLoggedInfo,
          and(
            eq(latestUserLoggedInfo.userId, schema.users.id),
            eq(latestUserLoggedInfo.rowNum, 1),
          ),
        )
        .where(
          and(
            eq(schema.sessions.id, sessionId),
            isNull(schema.sessions.deletedAt),
          ),
        )
        .limit(1);

      if (!result[0]) {
        this.logger.warn('No session found for broadcast', {
          sessionId,
        });
        return null;
      }

      this.logger.debug('Found session for broadcast', { sessionId });

      return result[0];
    } catch (error) {
      this.logger.error('Failed to find session for broadcast', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async findSessionCreatorInfo(sessionId: string): Promise<{
    creatorId: string | null;
    creatorType: string | null;
    creatorName: string | null;
  }> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const result = await db
        .select({
          createdByUserId: schema.sessions.createdByUserId,
          createdByAdminId: schema.sessions.createdByAdminId,
          isPublicUser: schema.sessions.isPublicUser,
          publicUserName: schema.sessions.publicUserName,
          publicUserIdentifier: schema.sessions.publicUserIdentifier,
          userFirstName: schema.users.firstName,
          userLastName: schema.users.lastName,
          userPreferredName: schema.users.preferredName,
          adminFirstName: schema.admins.firstName,
          adminLastName: schema.admins.lastName,
        })
        .from(schema.sessions)
        .leftJoin(
          schema.users,
          eq(schema.sessions.createdByUserId, schema.users.id),
        )
        .leftJoin(
          schema.admins,
          eq(schema.sessions.createdByAdminId, schema.admins.id),
        )
        .where(eq(schema.sessions.id, sessionId))
        .limit(1);

      if (!result[0]) {
        return { creatorId: null, creatorType: null, creatorName: null };
      }

      const data = result[0];
      let creatorId: string | null = null;
      let creatorType: string | null = null;
      let creatorName: string | null = null;

      if (data.createdByUserId) {
        creatorId = data.createdByUserId;
        creatorType = 'user';
        creatorName =
          data.userPreferredName ||
          `${data.userFirstName || ''} ${data.userLastName || ''}`.trim() ||
          'User';
      } else if (data.createdByAdminId) {
        creatorId = data.createdByAdminId;
        creatorType = 'admin';
        creatorName =
          `${data.adminFirstName || ''} ${data.adminLastName || ''}`.trim() ||
          'Admin';
      } else if (data.isPublicUser) {
        creatorId = data.publicUserIdentifier;
        creatorType = 'public';
        creatorName = data.publicUserName || 'Guest';
      }

      return { creatorId, creatorType, creatorName };
    } catch (error) {
      this.logger.error('Failed to find session creator info', {
        sessionId,
        error,
      });
      throw error;
    }
  }

  async findByUserAndPublicUser(
    userId: string,
    userType: UserType,
    limit: number,
    offset: number,
  ): Promise<{ sessions: Session[]; total: number }> {
    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const whereCondition =
        userType === 'user'
          ? eq(schema.sessions.createdByUserId, userId)
          : eq(schema.sessions.publicUserIdentifier, userId);

      // Get total count
      const [countResult] = await db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(schema.sessions)
        .where(and(isNull(schema.sessions.deletedAt), whereCondition));

      const total = countResult?.count || 0;

      const sessions = await db.query.sessions.findMany({
        where: and(isNull(schema.sessions.deletedAt), whereCondition),
        orderBy: [
          sql`CASE WHEN ${schema.sessions.status} = 'ACTIVE' THEN 1 ELSE 0 END DESC`,
          desc(schema.sessions.lastActivityAt),
        ],
        limit,
        offset,
      });

      return { sessions: sessions.map((r) => Session.fromDb(r)), total };
    } catch (error) {
      this.logger.error('Failed to find active session by user', {
        userId,
        userType,
        error,
      });
      throw error;
    }
  }

  // eslint-disable-next-line max-lines-per-function
  async findSessionsWithDetailByAdminId(
    adminId: string,
    params: GetAdminSessionListRequestDto,
    tx?: MainDrizzleTransactionScope,
  ): Promise<{ sessions: SessionListRow[]; total: number }> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const customerParticipant = aliasedTable(
        schema.sessionParticipants,
        'customer_participant',
      );
      const latestUserLogin = aliasedTable(
        schema.userLoggedInformation,
        'latest_user_login',
      );
      const latestPublicLogin = aliasedTable(
        schema.publicUserLoggedInformations,
        'latest_public_login',
      );

      const assignmentCondition = this.buildAssignmentCondition(
        params.assignmentFilter,
      );
      const statusCondition = params?.status?.length
        ? inArray(schema.sessions.status, params.status)
        : undefined;

      const lookbackDays = params?.lookbackDays;
      const cutoffDate =
        typeof lookbackDays === 'number' && lookbackDays > 0
          ? daysAgoUtc(lookbackDays)
          : undefined;

      const lookbackCondition =
        cutoffDate !== undefined
          ? or(
              // Show sessions that are NOT resolved (active sessions)
              eq(schema.sessions.status, SESSION_STATUS.ACTIVE),
              // OR show RESOLVED sessions only if they ended within the lookback window
              and(
                eq(schema.sessions.status, SESSION_STATUS.RESOLVED),
                isNotNull(schema.sessions.endChatRespondedAt),
                gte(schema.sessions.endChatRespondedAt, cutoffDate),
              ),
            )
          : undefined;

      const whereConditions = [
        eq(schema.sessionParticipants.adminId, adminId),
        isNull(schema.sessions.deletedAt),
        assignmentCondition,
        statusCondition,
        lookbackCondition,
      ].filter((c): c is SQL => c !== undefined);

      const orderByColumn = this.getOrderByColumn(params?.sortBy);
      const orderBy =
        params?.sortDirection === SORT_DIRECTION.DESC
          ? desc(orderByColumn)
          : asc(orderByColumn);

      const rows = await db
        .select({
          // Session fields
          sessionId: schema.sessions.id,
          sessionStatus: schema.sessions.status,
          sessionCreatedAt: schema.sessions.createdAt,
          lastActivityAt: schema.sessions.lastActivityAt,
          isPublicUser: schema.sessions.isPublicUser,
          publicUserIdentifier: schema.sessions.publicUserIdentifier,
          publicUserName: schema.sessions.publicUserName,
          createdByUserId: schema.sessions.createdByUserId,
          // Denormalized session fields
          totalMessages: schema.sessions.totalMessages,
          lastMessageId: sql<string | null>`
            CASE
              WHEN ${schema.sessionParticipants.isCurrentlyAssigned} = true THEN
                ${schema.sessions.lastMessageId}::text
              ELSE
                (
                  SELECT m.id::text
                  FROM ${schema.messages} m
                  WHERE m.session_id = ${schema.sessions.id}
                    AND m.deleted_at IS NULL
                    AND m.created_at <= ${schema.sessionParticipants.leftAt}
                  ORDER BY m.created_at DESC
                  LIMIT 1
                )
            END
          `.as('last_message_id'),
          lastMessageAt: sql<Date | null>`
            CASE
              WHEN ${schema.sessionParticipants.isCurrentlyAssigned} = true THEN
                ${schema.sessions.lastMessageAt}
              ELSE
                (
                  SELECT m.created_at
                  FROM ${schema.messages} m
                  WHERE m.session_id = ${schema.sessions.id}
                    AND m.deleted_at IS NULL
                    AND m.created_at <= ${schema.sessionParticipants.leftAt}
                  ORDER BY m.created_at DESC
                  LIMIT 1
                )
            END
          `.as('last_message_at'),
          lastMessagePreview: sql<string | null>`
            CASE
              WHEN ${schema.sessionParticipants.isCurrentlyAssigned} = true THEN
                ${schema.sessions.lastMessagePreview}
              ELSE
                (
                  SELECT LEFT(m.content, 100)
                  FROM ${schema.messages} m
                  WHERE m.session_id = ${schema.sessions.id}
                    AND m.deleted_at IS NULL
                    AND m.created_at <= ${schema.sessionParticipants.leftAt}
                  ORDER BY m.created_at DESC
                  LIMIT 1
                )
            END
          `.as('last_message_preview'),
          lastMessageSenderType: sql<string | null>`
            CASE
              WHEN ${schema.sessionParticipants.isCurrentlyAssigned} = true THEN
                ${schema.sessions.lastMessageSenderType}
              ELSE
                (
                  SELECT
                    CASE
                      WHEN m.sender_admin_id IS NOT NULL THEN 'ADMIN'
                      WHEN m.sender_user_id IS NOT NULL THEN 'user'
                      ELSE 'public'
                    END
                  FROM ${schema.messages} m
                  WHERE m.session_id = ${schema.sessions.id}
                    AND m.deleted_at IS NULL
                    AND m.created_at <= ${schema.sessionParticipants.leftAt}
                  ORDER BY m.created_at DESC
                  LIMIT 1
                )
            END
          `.as('last_message_sender_type'),
          lastMessageSenderName: sql<string | null>`
            CASE
              WHEN ${schema.sessionParticipants.isCurrentlyAssigned} = true THEN
                ${schema.sessions.lastMessageSenderName}
              ELSE
                (
                  SELECT
                    CASE
                      WHEN m.sender_admin_id IS NOT NULL THEN
                        (SELECT CONCAT(first_name, ' ', COALESCE(last_name, '')) FROM ${schema.admins} WHERE id = m.sender_admin_id)
                      WHEN m.sender_user_id IS NOT NULL THEN
                        (SELECT COALESCE(NULLIF(TRIM(preferred_name), ''), TRIM(CONCAT(first_name, ' ', COALESCE(last_name, ''))), 'User') FROM ${schema.users} WHERE id = m.sender_user_id)
                      ELSE
                        ${schema.sessions.publicUserName}
                    END
                  FROM ${schema.messages} m
                  WHERE m.session_id = ${schema.sessions.id}
                    AND m.deleted_at IS NULL
                    AND m.created_at <= ${schema.sessionParticipants.leftAt}
                  ORDER BY m.created_at DESC
                  LIMIT 1
                )
            END
          `.as('last_message_sender_name'),

          assignedAdminIds: schema.sessions.assignedAdminIds,
          // Admin's assignment info (from the admin's participant row)
          isCurrentlyAssigned: schema.sessionParticipants.isCurrentlyAssigned,
          joinedAt: schema.sessionParticipants.joinedAt,
          leftAt: schema.sessionParticipants.leftAt,
          leftReason: schema.sessionParticipants.leftReason,
          messagesHandled: schema.sessionParticipants.messagesHandled,
          firstResponseAt: schema.sessionParticipants.firstResponseAt,
          // Unread count for this admin
          unreadCount: sql<number>`
            CASE
              WHEN ${schema.sessionParticipants.isCurrentlyAssigned} = true THEN
                (
                  SELECT COUNT(*)::int
                  FROM ${schema.messages} m
                  WHERE m.session_id = ${schema.sessions.id}
                    AND m.deleted_at IS NULL
                    AND (m.sender_admin_id IS NULL OR m.sender_admin_id != ${adminId})
                    AND NOT EXISTS (
                      SELECT 1 FROM ${schema.messageReadReceipts} mrr
                      WHERE mrr.message_id = m.id
                        AND mrr.admin_id = ${adminId}
                    )
                )
              ELSE
                (
                  SELECT COUNT(*)::int
                  FROM ${schema.messages} m
                  WHERE m.session_id = ${schema.sessions.id}
                    AND m.deleted_at IS NULL
                    AND m.created_at <= ${schema.sessionParticipants.leftAt}
                    AND (m.sender_admin_id IS NULL OR m.sender_admin_id != ${adminId})
                    AND NOT EXISTS (
                      SELECT 1 FROM ${schema.messageReadReceipts} mrr
                      WHERE mrr.message_id = m.id
                        AND mrr.admin_id = ${adminId}
                    )
                )
            END
          `.as('unread_count'),
          // User info (for authenticated users)
          userId: schema.users.id,
          userEmail: schema.users.email,
          userFirstName: schema.users.firstName,
          userMiddleName: schema.users.middleName,
          userLastName: schema.users.lastName,
          userPreferredName: schema.users.preferredName,
          // User presence (from customer participant)
          customerStatus: customerParticipant.status,
          customerLastSeenAt: customerParticipant.lastSeenAt,
          // Membership info (for authenticated users)
          membershipName: schema.memberships.name,
          membershipActivationDate: schema.userMemberships.activationDate,
          membershipEndedAt: schema.userMemberships.endedAt,
          // Device info - authenticated users
          devicePlatform: sql<string | null>`
            COALESCE(
              ${latestUserLogin.platform},
              ${latestPublicLogin.platform}
            )
          `.as('device_platform'),
          deviceId: sql<string | null>`
            COALESCE(
              ${latestUserLogin.deviceId},
              ${latestPublicLogin.deviceId}
            )
          `.as('device_id'),
          deviceName: sql<string | null>`
            COALESCE(
              ${latestUserLogin.deviceName},
              ${latestPublicLogin.deviceName}
            )
          `.as('device_name'),
        })
        .from(schema.sessions)
        // Join admin's participant record
        .innerJoin(
          schema.sessionParticipants,
          and(
            eq(schema.sessions.id, schema.sessionParticipants.sessionId),
            eq(schema.sessionParticipants.adminId, adminId),
          ),
        )
        // Left join authenticated user
        .leftJoin(
          schema.users,
          eq(schema.sessions.createdByUserId, schema.users.id),
        )
        // Left join customer participant (for presence - either user or public)
        .leftJoin(
          customerParticipant,
          and(
            eq(schema.sessions.id, customerParticipant.sessionId),
            eq(customerParticipant.role, SESSION_PARTICIPANT_ROLES.CUSTOMER),
          ),
        )
        // Left join membership (for authenticated users)
        .leftJoin(
          schema.userMemberships,
          and(
            eq(schema.users.id, schema.userMemberships.userId),
            isNull(schema.userMemberships.endedAt),
          ),
        )
        .leftJoin(
          schema.memberships,
          eq(schema.userMemberships.membershipId, schema.memberships.id),
        )
        // Left join latest device info for authenticated users
        .leftJoin(
          latestUserLogin,
          and(
            eq(schema.users.id, latestUserLogin.userId),
            eq(
              latestUserLogin.id,
              sql`(
                SELECT id FROM user_logged_information uli
                WHERE uli.user_id = ${schema.users.id}
                ORDER BY uli.login_at DESC NULLS LAST
                LIMIT 1
              )`,
            ),
          ),
        )
        // Left join latest device info for public users
        .leftJoin(
          latestPublicLogin,
          and(
            eq(
              schema.sessions.publicUserIdentifier,
              latestPublicLogin.publicUserIdentifier,
            ),
            eq(
              latestPublicLogin.id,
              sql`(
                SELECT id FROM public_user_logged_informations puli
                WHERE puli.public_user_identifier = ${schema.sessions.publicUserIdentifier}
                ORDER BY puli.visited_at DESC NULLS LAST
                LIMIT 1
              )`,
            ),
          ),
        )
        .where(and(...whereConditions))
        .orderBy(orderBy)
        .limit(params?.limit ?? DEFAULT_PAGINATION.LIMIT)
        .offset(params?.offset ?? DEFAULT_PAGINATION.OFFSET);

      const totalResult = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.sessions)
        .innerJoin(
          schema.sessionParticipants,
          and(
            eq(schema.sessions.id, schema.sessionParticipants.sessionId),
            eq(schema.sessionParticipants.adminId, adminId),
          ),
        )
        .where(and(...whereConditions));

      const total = totalResult[0]?.count || 0;

      this.logger.info('Found sessions by admin ID', {
        adminId,
        params,
        sessionsCount: rows.length,
        total,
      });

      return {
        sessions: rows,
        total,
      };
    } catch (error) {
      this.logger.error('Failed to find sessions by admin ID', {
        adminId,
        params,
        error,
      });
      throw error;
    }
  }

  async findSupervisorSessionsWithDetail(
    adminId: string,
    params: GetSupervisorSessionListRequestDto,
    tx?: MainDrizzleTransactionScope,
  ): Promise<{ sessions: SupervisorSessionListRow[]; total: number }> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const customerParticipant = aliasedTable(
        schema.sessionParticipants,
        'customer_participant',
      );
      const latestUserLogin = aliasedTable(
        schema.userLoggedInformation,
        'latest_user_login',
      );
      const latestPublicLogin = aliasedTable(
        schema.publicUserLoggedInformations,
        'latest_public_login',
      );

      const whereConditions = this.buildSupervisorSessionListWhereConditions(
        params.status,
        params.assignmentStatus,
        params.search,
      );

      const orderByColumn = this.getSupervisorSessionListOrderByColumn(
        params?.sortBy,
      );
      const orderBy =
        params?.sortDirection === SORT_DIRECTION.DESC
          ? desc(orderByColumn)
          : asc(orderByColumn);

      const rows = await db
        .select({
          // Session fields
          sessionId: schema.sessions.id,
          sessionStatus: schema.sessions.status,
          sessionCreatedAt: schema.sessions.createdAt,
          lastActivityAt: schema.sessions.lastActivityAt,
          isPublicUser: sql<boolean>`COALESCE(${schema.sessions.isPublicUser}, false)`,
          publicUserIdentifier: schema.sessions.publicUserIdentifier,
          publicUserName: schema.sessions.publicUserName,
          createdByUserId: schema.sessions.createdByUserId,
          // Denormalized session fields
          totalMessages: schema.sessions.totalMessages,
          lastMessageId: schema.sessions.lastMessageId,
          lastMessageAt: schema.sessions.lastMessageAt,
          lastMessagePreview: schema.sessions.lastMessagePreview,
          lastMessageSenderType: schema.sessions.lastMessageSenderType,
          lastMessageSenderName: schema.sessions.lastMessageSenderName,
          assignedAdminIds: schema.sessions.assignedAdminIds,
          assignedAdminCount: schema.sessions.assignedAdminCount,
          firstAdminId: schema.sessions.firstAdminId,
          firstAdminAssignedAt: schema.sessions.firstAdminAssignedAt,
          unreadCount: sql<number>`(
            SELECT COUNT(*)::int
            FROM ${schema.messages} m
            WHERE m.session_id = ${schema.sessions.id}
              AND m.deleted_at IS NULL
              AND (m.sender_admin_id IS NULL OR m.sender_admin_id != ${adminId})
              AND NOT EXISTS (
                SELECT 1 FROM ${schema.messageReadReceipts} mrr
                WHERE mrr.message_id = m.id
                  AND mrr.admin_id = ${adminId}
              )
          )`.as('unread_count'),
          // User info
          userId: schema.users.id,
          userEmail: schema.users.email,
          userFirstName: schema.users.firstName,
          userMiddleName: schema.users.middleName,
          userLastName: schema.users.lastName,
          userPreferredName: schema.users.preferredName,
          // User presence
          customerStatus: customerParticipant.status,
          customerLastSeenAt: customerParticipant.lastSeenAt,
          // Membership info
          membershipName: schema.memberships.name,
          membershipActivationDate: schema.userMemberships.activationDate,
          membershipEndedAt: schema.userMemberships.endedAt,
          // Device info
          devicePlatform: sql<string | null>`
            COALESCE(
              ${latestUserLogin.platform},
              ${latestPublicLogin.platform}
            )
          `.as('device_platform'),
          deviceId: sql<string | null>`
            COALESCE(
              ${latestUserLogin.deviceId},
              ${latestPublicLogin.deviceId}
            )
          `.as('device_id'),
          deviceName: sql<string | null>`
            COALESCE(
              ${latestUserLogin.deviceName},
              ${latestPublicLogin.deviceName}
            )
          `.as('device_name'),
        })
        .from(schema.sessions)
        // Left join authenticated user
        .leftJoin(
          schema.users,
          eq(schema.sessions.createdByUserId, schema.users.id),
        )
        // Left join customer participant (for presence)
        .leftJoin(
          customerParticipant,
          and(
            eq(schema.sessions.id, customerParticipant.sessionId),
            eq(customerParticipant.role, SESSION_PARTICIPANT_ROLES.CUSTOMER),
          ),
        )
        // Left join membership
        .leftJoin(
          schema.userMemberships,
          and(
            eq(schema.users.id, schema.userMemberships.userId),
            isNull(schema.userMemberships.endedAt),
          ),
        )
        .leftJoin(
          schema.memberships,
          eq(schema.userMemberships.membershipId, schema.memberships.id),
        )
        // Left join latest device info for authenticated users
        .leftJoin(
          latestUserLogin,
          and(
            eq(schema.users.id, latestUserLogin.userId),
            eq(
              latestUserLogin.id,
              sql`(
                SELECT id FROM user_logged_information uli
                WHERE uli.user_id = ${schema.users.id}
                ORDER BY uli.login_at DESC NULLS LAST
                LIMIT 1
              )`,
            ),
          ),
        )
        // Left join latest device info for public users
        .leftJoin(
          latestPublicLogin,
          and(
            eq(
              schema.sessions.publicUserIdentifier,
              latestPublicLogin.publicUserIdentifier,
            ),
            eq(
              latestPublicLogin.id,
              sql`(
                SELECT id FROM public_user_logged_informations puli
                WHERE puli.public_user_identifier = ${schema.sessions.publicUserIdentifier}
                ORDER BY puli.visited_at DESC NULLS LAST
                LIMIT 1
              )`,
            ),
          ),
        )
        .where(and(...whereConditions))
        .orderBy(orderBy)
        .limit(params?.limit ?? DEFAULT_PAGINATION.LIMIT)
        .offset(params?.offset ?? DEFAULT_PAGINATION.OFFSET);

      const totalResult = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.sessions)
        .leftJoin(
          schema.users,
          eq(schema.sessions.createdByUserId, schema.users.id),
        )
        .where(and(...whereConditions));

      const total = totalResult[0]?.count || 0;

      this.logger.info('Found supervisor sessions', {
        params,
        sessionsCount: rows.length,
        total,
      });

      return {
        sessions: rows,
        total,
      };
    } catch (error) {
      this.logger.error('Failed to find sessions for supervisor', {
        params,
        error,
      });
      throw error;
    }
  }

  private buildAssignmentCondition(
    filter?: GetAdminSessionListAssignmentFilter,
  ): SQL | undefined {
    const schema = this.db.schema;
    switch (filter) {
      case GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER.ASSIGNED:
        return eq(schema.sessionParticipants.isCurrentlyAssigned, true);
      case GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER.HISTORY:
        return and(
          eq(schema.sessionParticipants.isCurrentlyAssigned, false),
          isNotNull(schema.sessionParticipants.leftAt),
        );
      case GET_ADMIN_SESSION_LIST_ASSIGNMENT_FILTER.ALL:
      default:
        return or(
          eq(schema.sessionParticipants.isCurrentlyAssigned, true),
          and(
            eq(schema.sessionParticipants.isCurrentlyAssigned, false),
            isNotNull(schema.sessionParticipants.leftAt),
          ),
        );
    }
  }

  private getOrderByColumn(sortBy?: GetAdminSessionListSortBy) {
    const schema = this.db.schema;
    switch (sortBy) {
      case GET_ADMIN_SESSION_LIST_SORT_BY.CREATED_AT:
        return schema.sessions.createdAt;
      case GET_ADMIN_SESSION_LIST_SORT_BY.JOINED_AT:
        return schema.sessionParticipants.joinedAt;
      case GET_ADMIN_SESSION_LIST_SORT_BY.LEFT_AT:
        return schema.sessionParticipants.leftAt;
      case GET_ADMIN_SESSION_LIST_SORT_BY.LAST_ACTIVITY_AT:
      default:
        return schema.sessions.lastActivityAt;
    }
  }

  private buildSupervisorSessionListWhereConditions(
    status?: SessionStatus[],
    assignmentStatus?: GetSupervisorSessionListAssignmentStatus,
    search?: string,
  ): SQL[] {
    const schema = this.db.schema;

    const statusCondition = status?.length
      ? inArray(schema.sessions.status, status)
      : undefined;
    const conditions: SQL[] = [
      isNull(schema.sessions.deletedAt),
      statusCondition,
    ].filter((c): c is SQL => c !== undefined);

    if (assignmentStatus) {
      switch (assignmentStatus) {
        case GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS.ASSIGNED:
          conditions.push(gt(schema.sessions.assignedAdminCount, 0));
          break;
        case GET_SUPERVISOR_SESSION_LIST_ASSIGNMENT_STATUS.UNASSIGNED:
          conditions.push(eq(schema.sessions.assignedAdminCount, 0));
          break;
        // 'all' - no filter needed
      }
    }

    if (search?.trim()) {
      const searchPattern = `%${search.trim()}%`;
      conditions.push(
        or(
          ilike(schema.sessions.publicUserName, searchPattern),
          ilike(schema.users.firstName, searchPattern),
          ilike(schema.users.lastName, searchPattern),
          ilike(schema.users.preferredName, searchPattern),
          ilike(schema.users.email, searchPattern),
          ilike(schema.messages.content, searchPattern),
        )!,
      );
    }

    return conditions;
  }

  private getSupervisorSessionListOrderByColumn(
    sortBy?: GetSupervisorSessionListSortBy,
  ) {
    const schema = this.db.schema;
    switch (sortBy) {
      case GET_SUPERVISOR_SESSION_LIST_SORT_BY.CREATED_AT:
        return schema.sessions.createdAt;
      case GET_SUPERVISOR_SESSION_LIST_SORT_BY.TOTAL_MESSAGES:
        return schema.sessions.totalMessages;
      case GET_SUPERVISOR_SESSION_LIST_SORT_BY.CUSTOMER_UNREAD_COUNT:
        return schema.sessions.customerUnreadCount;
      case GET_SUPERVISOR_SESSION_LIST_SORT_BY.LAST_ACTIVITY_AT:
      default:
        return schema.sessions.lastActivityAt;
    }
  }
}
