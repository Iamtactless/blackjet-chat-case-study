import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { ZodError, ZodSchema } from 'zod';

@Injectable()
export class WebSocketValidationPipe implements PipeTransform {
  constructor(private schema: ZodSchema) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    try {
      let dataToValidate = value;

      // Socket.IO wraps the data - extract it first
      // The pipe receives the raw Socket.IO data format
      if (Array.isArray(value)) {
        // Socket.IO sends data as array of arguments [payload, ack?]
        // Get the first element which is the actual payload
        dataToValidate = value[0];
      }

      // Handle undefined/null after array extraction
      if (dataToValidate === undefined || dataToValidate === null) {
        dataToValidate = {};
      }

      // Now validate the extracted data
      const result = this.schema.parse(dataToValidate);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      return result;
    } catch (error) {
      if (error instanceof ZodError) {
        throw new WsException({
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          errors: error.errors.map((err) => ({
            path: err.path.join('.') || 'root',
            message: err.message,
            code: err.code,
          })),
        });
      }
      throw new WsException({
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: error,
      });
    }
  }
}
