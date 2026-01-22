import { MainSchema } from '@blackjet/database';
import { generateUUID } from '@blackjet/uuid';

import {
  ATTACHMENT_UPLOAD_STATUS,
  AttachmentUploadStatus,
} from '../constants/chat.constants';

export class MessageAttachment {
  constructor(
    public readonly id: string,
    public readonly messageId: string,
    public readonly s3FileId: string,
    public readonly thumbnailS3FileId: string | null,
    public readonly uploadStatus: AttachmentUploadStatus,
    public readonly createdAt: Date | null,
  ) {}

  static fromDb(data: MainSchema.MessageAttachment): MessageAttachment {
    return new MessageAttachment(
      data.id,
      data.messageId,
      data.s3FileId,
      data.thumbnailS3FileId,
      data.uploadStatus as AttachmentUploadStatus,
      data.createdAt,
    );
  }

  static create(params: {
    id?: string;
    messageId: string;
    s3FileId: string;
    thumbnailS3FileId?: string;
  }): MessageAttachment {
    return new MessageAttachment(
      params.id ?? generateUUID(),
      params.messageId,
      params.s3FileId,
      params.thumbnailS3FileId ?? null,
      ATTACHMENT_UPLOAD_STATUS.UPLOADED,
      new Date(),
    );
  }
}
