import { MainSchema } from '@blackjet/database';

export class ChatFileValidation implements MainSchema.NewChatFileValidation {
  constructor(
    public readonly id: string,
    public readonly fileExtension: string,
    public readonly mimeType: string,
    public readonly maxSizeMb: number | null,
    public readonly isAllowed: boolean | null,
    public readonly createdAt: Date | null,
    public readonly modifiedAt: Date | null,
  ) {}

  static fromDb(data: MainSchema.ChatFileValidation): ChatFileValidation {
    return new ChatFileValidation(
      data.id,
      data.fileExtension,
      data.mimeType,
      data.maxSizeMb,
      data.isAllowed,
      data.createdAt,
      data.modifiedAt,
    );
  }

  isValidFileSize(fileSizeBytes: number): boolean {
    if (!this.maxSizeMb) return true;
    const maxSizeBytes = this.maxSizeMb * 1024 * 1024;
    return fileSizeBytes <= maxSizeBytes;
  }
}
