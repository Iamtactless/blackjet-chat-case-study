import { UserType } from '@blackjet/auth';
import { Injectable } from '@nestjs/common';

import { UploadFileChunkUseCase } from '../use-cases/upload-file-chunk/upload-file-chunk.use-case';
import {
  UploadFileChunkRequestDto,
  UploadFileChunkResponseDto,
} from '../../presentation/dtos/upload-file-chunk.dto';
import { CompleteFileUploadUseCase } from '../use-cases/complete-file-upload/complete-file-upload.use-case';
import {
  CompleteFileUploadRequestDto,
  CompleteFileUploadResponseDto,
} from '../../presentation/dtos/complete-file-upload.dto';

@Injectable()
export class FileUploadHandler {
  constructor(
    private readonly uploadFileChunkUseCase: UploadFileChunkUseCase,
    private readonly completeFileUploadUseCase: CompleteFileUploadUseCase,
  ) {}

  async uploadFileChunk(
    payload: UploadFileChunkRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<UploadFileChunkResponseDto> {
    return this.uploadFileChunkUseCase.execute(
      payload,
      socketId,
      userId,
      userType,
    );
  }

  async completeFileUpload(
    payload: CompleteFileUploadRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<CompleteFileUploadResponseDto> {
    return this.completeFileUploadUseCase.execute(
      payload,
      socketId,
      userId,
      userType,
    );
  }
}
