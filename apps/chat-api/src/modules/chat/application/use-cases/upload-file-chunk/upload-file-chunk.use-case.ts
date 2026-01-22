import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  GATEWAY_NAMESPACE,
  UPLOAD_FILE_STATUS,
} from '~/modules/chat/domain/constants/chat.constants';
import { FileChunkManagerService } from '~/modules/chat/infrastructure/services/file-chunk-manager.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  UploadFileChunkRequestDto,
  UploadFileChunkResponseDto,
} from '~/modules/chat/presentation/dtos/upload-file-chunk.dto';

@Injectable()
export class UploadFileChunkUseCase {
  private readonly logger = new Logger(UploadFileChunkUseCase.name);

  constructor(
    private readonly fileChunkManager: FileChunkManagerService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly validationService: ValidationService,
  ) {}

  /**
   * Upload file chunk
   */
  async execute(
    payload: UploadFileChunkRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<UploadFileChunkResponseDto> {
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

    try {
      const uploadInfo = this.fileChunkManager.getUploadInfo(payload.uploadId);
      if (!uploadInfo) {
        try {
          await this.fileChunkManager.startUpload(payload);

          this.logger.debug(`Started new file upload`, {
            uploadId: payload.uploadId,
          });
        } catch (error) {
          this.logger.error('Failed to start file upload', {
            error,
            uploadId: payload.uploadId,
          });

          void this.userEmitEventService.fileUploadProgress(
            socketId,
            namespace,
            {
              uploadId: payload.uploadId,
              sessionId: payload.sessionId,
              progress: 0,
              status: UPLOAD_FILE_STATUS.FAILED,
              error: error.message,
            },
          );
        }
      }

      const progress = this.fileChunkManager.addChunk(
        payload.uploadId,
        payload.chunkIndex,
        payload.chunk,
      );

      this.logger.debug('Chunk processed successfully', {
        uploadId: payload.uploadId,
        chunkIndex: payload.chunkIndex,
        progress: progress.progress,
        chunksReceived: progress.chunksReceived,
        totalChunks: progress.totalChunks,
      });

      void this.userEmitEventService.fileUploadProgress(socketId, namespace, {
        uploadId: payload.uploadId,
        sessionId: payload.sessionId,
        progress: progress.progress,
        status: progress.status,
      });

      if (progress.progress === 100) {
        this.logger.info('File upload completed', {
          uploadId: payload.uploadId,
          fileName: payload.fileName,
          totalChunks: payload.totalChunks,
        });
      } else if (progress.progress % 25 === 0 && progress.progress > 0) {
        this.logger.info('Upload milestone reached', {
          uploadId: payload.uploadId,
          progress: progress.progress,
        });
      }

      return {
        success: true,
        progress: progress.progress,
        chunksReceived: progress.chunksReceived,
        totalChunks: progress.totalChunks,
      };
    } catch (error) {
      this.logger.error('Error uploading file chunk', {
        error,
        uploadId: payload.uploadId,
      });

      const currentProgress = this.fileChunkManager.getUploadProgress(
        payload.uploadId,
      );

      void this.userEmitEventService.fileUploadProgress(socketId, namespace, {
        uploadId: payload.uploadId,
        sessionId: payload.sessionId,
        progress: currentProgress?.progress ?? 0,
        chunksReceived: currentProgress?.chunksReceived ?? 0,
        totalChunks: currentProgress?.totalChunks ?? payload.totalChunks,
        status: UPLOAD_FILE_STATUS.FAILED,
        error: error.message,
      });

      return {
        success: false,
        progress: currentProgress?.progress ?? 0,
        chunksReceived: currentProgress?.chunksReceived ?? 0,
        totalChunks: currentProgress?.totalChunks ?? payload.totalChunks,
      };
    }
  }
}
