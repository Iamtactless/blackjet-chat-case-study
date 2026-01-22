import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Custom decorator to extract WebSocket message body
 * Handles Socket.IO's message format properly
 */
export const WsBody = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const messageData = ctx.switchToWs().getData();

    // Socket.IO sends data as arguments array
    // The actual payload is usually in the first element
    if (Array.isArray(messageData)) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      return messageData[0];
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return messageData;
  },
);
