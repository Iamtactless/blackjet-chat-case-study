import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { PresenceService } from './presence.service';

@Injectable()
export class TypingIndicatorService {
  private readonly logger = new Logger(TypingIndicatorService.name);
  private readonly TYPING_TIMEOUT = 3000; // 3 seconds
  private typingTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor(private readonly presenceService: PresenceService) {}

  async handleTyping(
    userId: string,
    userType: UserType,
    sessionId: string,
    isTyping: boolean,
  ): Promise<void> {
    this.logger.debug('Handling typing indicator', {
      userId,
      userType,
      sessionId,
      isTyping,
    });

    // Get user presence for broadcasting
    const presence = await this.presenceService.getUserPresence(
      userId,
      userType,
    );
    if (!presence) {
      this.logger.warn('Cannot broadcast typing: user presence not found', {
        userId,
        userType,
      });
      return;
    }

    // Update presence
    await this.presenceService.setUserTyping(
      userId,
      userType,
      isTyping,
      sessionId,
    );

    // Auto-clear typing status after timeout if user is typing
    if (isTyping) {
      this.scheduleTypingClear(userId, userType, sessionId);
    } else {
      this.cancelTypingClear(userId);
    }
  }

  async isTyping(userId: string, userType: UserType): Promise<boolean> {
    return this.presenceService.isUserTyping(userId, userType);
  }

  async clearTyping(
    userId: string,
    userType: UserType,
    sessionId: string,
  ): Promise<void> {
    const key = `${userId}:${userType}:${sessionId}`;
    this.cancelTypingClear(key);
    await this.handleTyping(userId, userType, sessionId, false);
  }

  async clearSessionTyping(sessionId: string): Promise<void> {
    const typingUsers = await this.presenceService.getTypingUsersInSession(
      sessionId,
    );

    for (const user of typingUsers) {
      await this.clearTyping(user.userId, user.userType, sessionId);
    }

    this.logger.info('Cleared all typing indicators for session', {
      sessionId,
      clearedCount: typingUsers.length,
    });
  }

  private scheduleTypingClear(
    userId: string,
    userType: UserType,
    sessionId: string,
  ): void {
    const key = `${userId}:${userType}:${sessionId}`;

    // Clear existing timer if any
    this.cancelTypingClear(key);

    // Set new timer
    const timer = setTimeout(() => {
      void (async () => {
        this.logger.debug('Auto-clearing typing status', {
          userId,
          userType,
          sessionId,
        });

        await this.handleTyping(userId, userType, sessionId, false);
        this.typingTimers.delete(key);
      })();
    }, this.TYPING_TIMEOUT);

    this.typingTimers.set(key, timer);
  }

  private cancelTypingClear(key: string): void {
    const existingTimer = this.typingTimers.get(key);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.typingTimers.delete(key);
    }
  }
}
