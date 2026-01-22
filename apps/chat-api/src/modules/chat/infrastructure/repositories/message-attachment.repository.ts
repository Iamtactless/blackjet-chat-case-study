import {
  and,
  eq,
  inArray,
  MainDrizzleTransactionScope,
} from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { MessageAttachment } from '../../domain/entities/message-attachment.entity';
import { AttachmentRow } from '../../domain/types/admin-chat-history.type';

import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class MessageAttachmentRepository {
  private readonly logger = new Logger(MessageAttachmentRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findAttachmentsByMessageIds(
    messageIds: string[],
  ): Promise<Map<string, Array<AttachmentRow>>> {
    if (messageIds.length === 0) {
      return new Map();
    }

    try {
      const db = this.db.mainDb;
      const schema = this.db.schema;

      const attachments = await db
        .select({
          messageId: schema.messageAttachments.messageId,
          id: schema.messageAttachments.id,
          s3FileId: schema.messageAttachments.s3FileId,
          url: schema.s3Files.publicUrl,
          name: schema.s3Files.originalFilename,
          size: schema.s3Files.sizeBytes,
          mimeType: schema.s3Files.contentType,
        })
        .from(schema.messageAttachments)
        .innerJoin(
          schema.s3Files,
          eq(schema.messageAttachments.s3FileId, schema.s3Files.id),
        )
        .where(
          and(
            inArray(schema.messageAttachments.messageId, messageIds),
            eq(schema.messageAttachments.uploadStatus, 'UPLOADED'),
          ),
        );

      const attachmentsMap = new Map<string, Array<AttachmentRow>>();

      for (const attachment of attachments) {
        if (!attachmentsMap.has(attachment.messageId)) {
          attachmentsMap.set(attachment.messageId, []);
        }
        attachmentsMap.get(attachment.messageId)!.push({
          id: attachment.id,
          url: attachment.url || '',
          s3FileId: attachment.s3FileId,
          name: attachment.name,
          size: parseInt(attachment.size || '0', 10),
          mimeType: attachment.mimeType || 'application/octet-stream',
        });
      }

      return attachmentsMap;
    } catch (error) {
      this.logger.error('Failed to find attachments by message IDs', {
        messageIds,
        error,
      });
      throw error;
    }
  }

  async bulkCreate(
    payload: MessageAttachment[],
    tx?: MainDrizzleTransactionScope,
  ): Promise<MessageAttachment[]> {
    try {
      const db = tx ?? this.db.mainDb;
      const schema = this.db.schema;

      const results = await db
        .insert(schema.messageAttachments)
        .values(payload)
        .returning();

      if (results.length === 0) {
        this.logger.warn('No message attachments were created in bulkCreate', {
          payload,
        });
        return [];
      }

      return results.map((result) => MessageAttachment.fromDb(result));
    } catch (error) {
      this.logger.error('Failed to bulk create message attachments', {
        error,
        payload,
      });
      throw error;
    }
  }
}
