import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { catchError, Observable, tap } from 'rxjs';

import {
  UPDATE_LAST_SEEN_KEY,
  UpdateLastSeenOptions,
} from '../decorators/update-last-seen.decorator';

import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';

@Injectable()
export class LastSeenInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LastSeenInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly presenceService: PresenceService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // Get the decorator metadata
    const options = this.reflector.get<UpdateLastSeenOptions | undefined>(
      UPDATE_LAST_SEEN_KEY,
      context.getHandler(),
    );

    // If no decorator, just continue
    if (!options) {
      return next.handle();
    }

    const client = context.switchToWs().getClient<AuthenticatedSocket>();
    const data = context.switchToWs().getData();

    // Extract user info from socket
    const userId = client.data?.user?.id;
    const userType = client.data?.user?.type;

    if (!userId || !userType) {
      this.logger.warn(
        'Cannot update lastSeen: user info not found in socket',
        {
          socketId: client.id,
        },
      );
      return next.handle();
    }

    // Extract sessionId if needed
    let sessionId: string | undefined;
    if (options.includeSession) {
      sessionId = options.sessionIdExtractor
        ? options.sessionIdExtractor(data)
        : data?.sessionId;
    }

    // Update before handler execution
    if (options.timing === 'before') {
      this.updateLastSeen(userId, userType, sessionId, client.id);
    }

    // Execute the handler and update after if needed
    return next.handle().pipe(
      tap(() => {
        if (options.timing === 'after') {
          this.updateLastSeen(userId, userType, sessionId, client.id);
        }
      }),
      catchError((error) => {
        // Still update lastSeen even if handler fails
        if (options.timing === 'after') {
          this.updateLastSeen(userId, userType, sessionId, client.id);
        }
        throw error;
      }),
    );
  }

  private updateLastSeen(
    userId: string,
    userType: UserType,
    sessionId: string | undefined,
    socketId: string,
  ): void {
    this.presenceService
      .updateLastSeen(userId, userType, sessionId)
      .then(() => {
        this.logger.debug('Updated lastSeen via interceptor', {
          userId,
          userType,
          sessionId,
          socketId,
        });
      })
      .catch((error) => {
        this.logger.error('Failed to update lastSeen via interceptor', {
          userId,
          userType,
          sessionId,
          socketId,
          error,
        });
      });
  }
}
