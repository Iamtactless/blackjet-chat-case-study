import { eq } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { ChatFileValidation } from '../../domain/entities/chat-file-validation.entity';

import { CacheService } from '~/shared/infrastructure/cache/cache.service';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class ChatFileValidationRepository {
  private readonly logger = new Logger(ChatFileValidationRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findAllowed(): Promise<ChatFileValidation[] | null> {
    try {
      const schema = this.db.schema;
      const result = await this.db.mainDb.query.chatFileValidations.findMany({
        where: eq(schema.chatFileValidations.isAllowed, true),
      });

      if (result.length === 0) {
        this.logger.debug('No allowed chat file validations found');
        return null;
      }

      return result.map((r) => ChatFileValidation.fromDb(r));
    } catch (error) {
      this.logger.error('Failed to find allowed chat file validations', {
        error,
      });
      throw error;
    }
  }

  async findByFileExtension(
    extension: string,
  ): Promise<ChatFileValidation | null> {
    try {
      const schema = this.db.schema;
      const result = await this.db.mainDb.query.chatFileValidations.findFirst({
        where: eq(schema.chatFileValidations.fileExtension, extension),
      });

      if (!result) {
        this.logger.debug('Chat file validation not found for extension', {
          extension,
        });
        return null;
      }

      return ChatFileValidation.fromDb(result);
    } catch (error) {
      this.logger.error('Failed to find chat file validation by extension', {
        error,
        extension,
      });
      throw error;
    }
  }
}
