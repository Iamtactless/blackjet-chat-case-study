import { UserType } from '@blackjet/auth';
import { MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  MESSAGE_STATUS,
  MESSAGE_TYPE,
  USER_TYPE,
} from '../../domain/constants/chat.constants';
import { MessageAttachment } from '../../domain/entities/message-attachment.entity';
import { MessageReadReceipt } from '../../domain/entities/message-read-receipt.entity';
import { Message } from '../../domain/entities/message.entity';
import {
  EditMessageFailedException,
  MessageNotFoundException,
  UnsendMessageFailedException,
} from '../../domain/exceptions/message.exception';
import { EditMessageRequestDto } from '../../presentation/dtos/edit-message.dto';
import { ReadMessageRequestDto } from '../../presentation/dtos/read-message.dto';
import { SendMessageRequestDto } from '../../presentation/dtos/send-message.dto';
import { UnsendMessageRequestDto } from '../../presentation/dtos/unsend-message.dto';
import { MessageAttachmentRepository } from '../repositories/message-attachment.repository';
import { MessageReadReceiptRepository } from '../repositories/message-read-receipt.repository';
import { MessageRepository } from '../repositories/message.repository';
import { SessionParticipantRepository } from '../repositories/session-participant.repository';

@Injectable()
export class MessageManagementService {
  private readonly logger = new Logger(MessageManagementService.name);

  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly messageReadReceiptRepository: MessageReadReceiptRepository,
    private readonly messageAttachmentRepository: MessageAttachmentRepository,
    private readonly sessionParticipantRepository: SessionParticipantRepository,
  ) {}

  async getMessageById(messageid: string): Promise<Message> {
    this.logger.info(`Fetching message for messageId: ${messageid}`);

    const message = await this.messageRepository.findById(messageid);
    if (!message) {
      this.logger.warn(`Message not found for messageId: ${messageid}`);
      throw new MessageNotFoundException();
    }

    this.logger.info(
      `Message fetched successfully for messageId: ${messageid}`,
      { message },
    );

    return message;
  }

  async sendMessage(
    payload: SendMessageRequestDto,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Message> {
    this.logger.info(
      `Sending message for userId: ${userId}, userType: ${userType}`,
      { payload },
    );

    const messageType =
      payload.attachmentIds && payload.attachmentIds.length > 0
        ? MESSAGE_TYPE.ATTACHMENT
        : MESSAGE_TYPE.TEXT;

    // Save the message
    const message = await this.messageRepository.create(
      Message.create({
        userId,
        userType,
        sessionId: payload.sessionId,
        messageType,
        content: payload.content,
      }),
      tx,
    );

    // Mark as read for the sender
    if (message) {
      await this.messageReadReceiptRepository.upsert(
        MessageReadReceipt.create({
          messageId: message.id,
          userId,
          userType,
        }),
        userId,
        userType,
        tx,
      );

      // Attachments
      if (payload.attachmentIds && payload.attachmentIds.length > 0) {
        await this.messageAttachmentRepository.bulkCreate(
          payload.attachmentIds.map((att) =>
            MessageAttachment.create({
              messageId: message.id,
              s3FileId: att,
            }),
          ),
          tx,
        );
      }
    }

    this.logger.info(`Message sent successfully for userId: ${userId}`, {
      messageId: message?.id,
    });

    return message;
  }

  async editMessage(
    payload: EditMessageRequestDto,
    message: Message,
    userId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Message> {
    this.logger.info(
      `Editing message for messageId: ${payload.messageId}, userId: ${userId}`,
      {
        payload,
      },
    );

    const editedMessage = await this.messageRepository.update(
      message.id,
      {
        content: payload.newContent,
        originalContent: message.content,
        status: MESSAGE_STATUS.EDITED,
        editedAt: new Date(),
      },
      tx,
    );

    if (!editedMessage) {
      this.logger.warn(
        `Failed to edit message for messageId: ${payload.messageId}`,
      );
      throw new EditMessageFailedException();
    }

    this.logger.info(
      `Message edited successfully for messageId: ${payload.messageId}`,
      {
        editedMessage,
      },
    );

    return editedMessage;
  }

  async unsendMessage(
    payload: UnsendMessageRequestDto,
    message: Message,
    userId: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<Message> {
    this.logger.info(
      `Unsending message for messageId: ${payload.messageId}, userId: ${userId}`,
      {
        payload,
      },
    );

    const unsentMessage = await this.messageRepository.update(
      message.id,
      {
        status: MESSAGE_STATUS.DELETED,
        deletedAt: new Date(),
      },
      tx,
    );

    if (!unsentMessage) {
      this.logger.warn(
        `Failed to unsend message for messageId: ${payload.messageId}`,
      );
      throw new UnsendMessageFailedException();
    }

    this.logger.info(
      `Message edited successfully for messageId: ${payload.messageId}`,
      {
        unsentMessage,
      },
    );

    return unsentMessage;
  }

  async readMessage(
    payload: ReadMessageRequestDto,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<string[]> {
    if (!payload.messageIds || payload.messageIds.length === 0) {
      this.logger.info(
        `No messageIds provided to read for sessionId: ${payload.sessionId}, userId: ${userId}`,
      );
      return [];
    }

    this.logger.info(
      `Read message for sessionId: ${payload.sessionId} with total ${payload.messageIds.length}`,
      {
        payload,
      },
    );

    const values = payload.messageIds.map((messageId) =>
      MessageReadReceipt.create({
        messageId,
        userId,
        userType,
      }),
    );

    const readReceiptIds = await this.messageReadReceiptRepository.bulkUpsert(
      values,
      userId,
      userType,
      tx,
    );

    // Update `lastReadAt` and `lastReadMessageId` for the participants
    // (the trigger handles `unread_count` decrement)
    if (readReceiptIds.length > 0) {
      const lastMessageId = payload.messageIds[payload.messageIds.length - 1];
      await this.sessionParticipantRepository.updateLastRead(
        {
          sessionId: payload.sessionId,
          userId,
          userType,
          messageId: lastMessageId,
        },
        tx,
      );
    }

    this.logger.info(
      `Messages read successfully for sessionId: ${payload.sessionId}`,
      {
        readReceiptsCount: readReceiptIds.length,
      },
    );

    return readReceiptIds;
  }

  async readAllMessages(
    sessionId: string,
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<string[]> {
    this.logger.info(`Read all messages for sessionId: ${sessionId}`);

    const readReceiptIds =
      await this.messageReadReceiptRepository.markSessionMessagesAsRead(
        { sessionId, userId, userType },
        tx,
      );

    // Fallback: explicitly set `unread_count` to 0
    // This handles any edge cases where the trigger based count might be off
    await this.sessionParticipantRepository.resetUnreadCount(
      {
        sessionId,
        userId,
        userType,
      },
      tx,
    );

    this.logger.info(
      `All messages read successfully for sessionId: ${sessionId}`,
      {
        readReceiptCount: readReceiptIds.length,
      },
    );

    return readReceiptIds;
  }

  async getUnreadMessageCount(
    sessionId: string,
    userType?: UserType,
    userId?: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<number> {
    this.logger.info(
      `Getting unread message count for sessionId: ${sessionId}, userId: ${userId}`,
    );

    let participantId: string | undefined = userId;
    let participantType: UserType | undefined = userType;
    if (!userId || !userType) {
      const participant =
        await this.sessionParticipantRepository.findUserBySessionId(
          sessionId,
          tx,
        );
      if (!participant) {
        this.logger.warn(`No participant found for sessionId: ${sessionId}`);
        return 0;
      }

      if (participant.userId) {
        participantId = participant.userId;
        participantType = USER_TYPE.USER;
      } else if (participant.publicUserIdentifier) {
        participantId = participant.publicUserIdentifier;
        participantType = USER_TYPE.PUBLIC;
      }
    }

    if (!participantId || !participantType) {
      this.logger.warn(
        `Unable to determine participant for sessionId: ${sessionId}`,
      );
      return 0;
    }

    const unreadCount = await this.messageRepository.getUnreadMessageCount(
      sessionId,
      participantId,
      participantType,
      tx,
    );

    this.logger.info(`Unread message count fetched`, {
      sessionId,
      userId,
      userType,
      unreadCount,
    });

    return unreadCount;
  }
}
