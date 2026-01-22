import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { GATEWAY_NAMESPACE } from '~/modules/chat/domain/constants/chat.constants';
import { UploadFileNotCompletedException } from '~/modules/chat/domain/exceptions/upload.exception';
import { AttachmentUrlService } from '~/modules/chat/infrastructure/services/attachment-url.service';
import { FileChunkManagerService } from '~/modules/chat/infrastructure/services/file-chunk-manager.service';
import { FileUploadService } from '~/modules/chat/infrastructure/services/file-upload.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  CompleteFileUploadRequestDto,
  CompleteFileUploadResponseDto,
} from '~/modules/chat/presentation/dtos/complete-file-upload.dto';

@Injectable()
export class CompleteFileUploadUseCase {
  private readonly logger = new Logger(CompleteFileUploadUseCase.name);

  constructor(
    private readonly fileChunkManager: FileChunkManagerService,
    private readonly fileUploadService: FileUploadService,
    private readonly attachmentUrlService: AttachmentUrlService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly validationService: ValidationService,
  ) {}

  /**
   * Complete file upload by assembling chunks and storing the file
   */
  async execute(
    payload: CompleteFileUploadRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<CompleteFileUploadResponseDto> {
    this.logger.info(
      `Uploading file chunk for userId: ${userId}, userType: ${userType}`,
      {
        payload,
      },
    );

    const presence = await this.validationService.validateUser(
      userId,
      userType,
      payload.sessionId,
    );

    this.logger.info(
      `User presence for userId: ${userId}, userType: ${userType}`,
      {
        presence,
      },
    );

    const namespace =
      userType === 'admin' ? GATEWAY_NAMESPACE.ADMIN : GATEWAY_NAMESPACE.USER;

    // Check if upload is complete
    if (!this.fileChunkManager.isUploadComplete(payload.uploadId)) {
      this.logger.debug('Upload already completed', {
        uploadId: payload.uploadId,
      });
      throw new UploadFileNotCompletedException();
    }

    try {
      const file = this.fileChunkManager.getCompleteFile(payload.uploadId);

      const uploadedFile = await this.fileUploadService.uploadFile({
        fileBuffer: file.buffer,
        fileName: file.fileName,
        mimeType: file.mimeType,
        sessionId: payload.sessionId,
        userId,
        userType,
      });

      this.logger.info('File uploaded successfully', {
        attachmentId: uploadedFile.id,
        sessionId: payload.sessionId,
        userId,
        fileName: uploadedFile.fileName,
      });

      const signedUrl = await this.attachmentUrlService.generateSignedUrl(
        uploadedFile.s3FileId,
      );

      // Clean up the chunks
      this.fileChunkManager.cancelUpload(payload.uploadId);

      const response: CompleteFileUploadResponseDto = {
        uploadId: payload.uploadId,
        sessionId: payload.sessionId,
        attachment: {
          id: uploadedFile.id,
          s3FileId: uploadedFile.s3FileId,
          url: signedUrl.url ?? '',
          signedUrl: signedUrl.url ?? '',
          fileName: uploadedFile.fileName,
          fileSize: uploadedFile.fileSize,
          mimeType: uploadedFile.mimeType,
        },
      };

      await this.userEmitEventService.fileUploadComplete(
        socketId,
        namespace,
        response,
      );

      return response;
    } catch (error) {
      this.logger.error('Error during file upload completion', {
        error,
        uploadId: payload.uploadId,
      });

      // Clean up failed upload
      this.fileChunkManager.cancelUpload(payload.uploadId);

      throw error;
    }
  }
}
