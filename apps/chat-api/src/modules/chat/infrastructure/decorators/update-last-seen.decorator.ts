import { SetMetadata } from '@nestjs/common';

export const UPDATE_LAST_SEEN_KEY = 'update_last_seen';

export interface UpdateLastSeenOptions {
  /**
   * Whether to include sessionId in the update
   * If true, will try to extract sessionId from the event data
   */
  includeSession?: boolean;

  /**
   * Custom session ID extractor function
   * If not provided, will look for 'sessionId' in the data
   */
  sessionIdExtractor?: (data: Record<string, unknown>) => string | undefined;

  /**
   * Whether to update lastSeen before or after the handler executes
   * @default 'after'
   */
  timing?: 'before' | 'after';
}

/**
 * Decorator to automatically update user's lastSeen timestamp when this event handler is called
 *
 * @example
 * ```typescript
 * @UpdateLastSeen()
 * @SubscribeMessage('send_message')
 * async handleSendMessage(@ConnectedSocket() client: AuthenticatedSocket) {
 *   // lastSeen will be updated automatically
 * }
 * ```
 */
export const UpdateLastSeen = (options?: UpdateLastSeenOptions) =>
  SetMetadata(
    UPDATE_LAST_SEEN_KEY,
    options || { includeSession: false, timing: 'after' },
  );
