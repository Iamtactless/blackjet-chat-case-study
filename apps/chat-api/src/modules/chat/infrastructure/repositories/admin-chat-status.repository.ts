import { eq, lt, MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { AdminChatStatus } from '~/modules/chat/domain/entities/admin-chat-status.entity';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class AdminChatStatusRepository {
  private readonly logger = new Logger(AdminChatStatusRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findById(id: string): Promise<AdminChatStatus | null> {
    const db = this.db.mainDb;
    const schema = this.db.schema;

    const result = await db.query.adminChatStatus.findFirst({
      where: eq(schema.adminChatStatus.id, id),
    });

    return result ? AdminChatStatus.fromDb(result) : null;
  }

  async findByAdminId(
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminChatStatus | null> {
    const db = tx ?? this.db.mainDb;
    const schema = this.db.schema;

    const result = await db.query.adminChatStatus.findFirst({
      where: eq(schema.adminChatStatus.adminId, adminId),
    });

    return result ? AdminChatStatus.fromDb(result) : null;
  }

  async findOnlineAdmins(): Promise<AdminChatStatus[]> {
    const db = this.db.mainDb;
    const schema = this.db.schema;

    const results = await db.query.adminChatStatus.findMany({
      where: eq(schema.adminChatStatus.status, 'ONLINE'),
    });

    return results.map((result) => AdminChatStatus.fromDb(result));
  }

  async findAll(): Promise<AdminChatStatus[]> {
    const db = this.db.mainDb;

    const results = await db.query.adminChatStatus.findMany();

    return results.map((result) => AdminChatStatus.fromDb(result));
  }

  async findInactiveAdmins(
    inactivityThresholdMinutes: number,
  ): Promise<AdminChatStatus[]> {
    const db = this.db.mainDb;
    const schema = this.db.schema;

    const inactiveTime = new Date(
      Date.now() - inactivityThresholdMinutes * 60 * 1000,
    );

    const results = await db.query.adminChatStatus.findMany({
      where: lt(schema.adminChatStatus.lastActivityAt, inactiveTime),
    });

    return results.map((result) => AdminChatStatus.fromDb(result));
  }

  async upsert(
    status: AdminChatStatus,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminChatStatus> {
    const db = tx ?? this.db.mainDb;
    const schema = this.db.schema;

    const [upserted] = await db
      .insert(schema.adminChatStatus)
      .values(status)
      .onConflictDoUpdate({
        target: [schema.adminChatStatus.adminId],
        set: {
          status: status.status,
          socketId: status.socketId,
          lastActivityAt: status.lastActivityAt,
          modifiedAt: new Date(),
        },
      })
      .returning();

    this.logger.info('Upserted admin chat status', {
      id: upserted.id,
      adminId: upserted.adminId,
      status: upserted.status,
    });

    return AdminChatStatus.fromDb(upserted);
  }

  async updateSocketId(
    adminId: string,
    socketId: string | null,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    const db = tx ?? this.db.mainDb;
    const schema = this.db.schema;

    await db
      .update(schema.adminChatStatus)
      .set({
        socketId,
        modifiedAt: new Date(),
      })
      .where(eq(schema.adminChatStatus.adminId, adminId));

    this.logger.debug('Updated admin socket ID', { adminId, socketId });
  }

  async updateLastActivity(
    adminId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    const db = tx ?? this.db.mainDb;
    const schema = this.db.schema;

    await db
      .update(schema.adminChatStatus)
      .set({
        lastActivityAt: new Date(),
        modifiedAt: new Date(),
      })
      .where(eq(schema.adminChatStatus.adminId, adminId));

    this.logger.debug('Updated admin last activity', { adminId });
  }

  async delete(id: string, tx?: MainDrizzleTransactionScope): Promise<void> {
    const db = tx ?? this.db.mainDb;
    const schema = this.db.schema;

    await db
      .delete(schema.adminChatStatus)
      .where(eq(schema.adminChatStatus.id, id));

    this.logger.info('Deleted admin chat status', { id });
  }
}
