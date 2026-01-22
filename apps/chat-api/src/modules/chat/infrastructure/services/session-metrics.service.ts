import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { MainDrizzleTransactionScope } from '@blackjet/database';

import {
  PresenceNotFoundException,
  PresenceOfflineException,
} from '../../domain/exceptions/presence.exception';

import { CACHE_KEY } from '~/modules/chat/domain/constants/chat.constants';
import {
  PresenceService,
  PresenceStatus,
} from '~/modules/chat/infrastructure/services/presence.service';
import { CacheService } from '~/shared/infrastructure/cache/cache.service';

@Injectable()
export class SessionMetricsService {
  private readonly logger = new Logger(SessionMetricsService.name);
  private readonly PRESENCE_KEY = CACHE_KEY.PRESENCE;

  constructor(
    private readonly cacheService: CacheService,
    private readonly presenceService: PresenceService,
  ) {}

  async incrementAdminSessionCount(
    adminId: string,
    sessionId: string,
  ): Promise<number> {
    const key = `${this.PRESENCE_KEY}:admin:${adminId}`;

    const presenceData = await this.cacheService.get(key);
    if (!presenceData) {
      this.logger.warn(
        'Attempted to increment session count for admin without presence',
        {
          adminId,
        },
      );
      throw new PresenceNotFoundException();
    }

    const presence: PresenceStatus = JSON.parse(presenceData);

    // Check if admin is online
    if (presence.status !== 'ONLINE') {
      this.logger.warn(
        'Attempted to increment session count for offline admin',
        {
          adminId,
        },
      );
      throw new PresenceOfflineException();
    }

    // Update session count and assigned sessions
    const currentCount = presence.activeSessionCount || 0;
    const assignedSessions = presence.assignedSessionIds || [];

    // Add session ID if not already present
    if (!assignedSessions.includes(sessionId)) {
      assignedSessions.push(sessionId);
    }

    const updatedPresence: PresenceStatus = {
      ...presence,
      activeSessionCount: assignedSessions.length,
      assignedSessionIds: assignedSessions,
      lastSeen: new Date(),
    };

    // Save updated presence
    await this.cacheService.set(key, JSON.stringify(updatedPresence));

    this.logger.debug('Incremented session count for admin', {
      adminId,
      sessionId,
      newCount: updatedPresence.activeSessionCount,
    });

    return updatedPresence.activeSessionCount ?? currentCount;
  }

  async decrementAdminSessionCount(
    adminId: string,
    sessionIds: string[],
  ): Promise<number> {
    const key = `${this.PRESENCE_KEY}:admin:${adminId}`;

    // Get current presence
    const presenceData = await this.cacheService.get(key);
    if (!presenceData) {
      this.logger.warn(
        'Attempted to decrement session count for admin without presence',
        {
          adminId,
        },
      );
      return 0;
    }

    const presence: PresenceStatus = JSON.parse(presenceData);

    // Remove session IDs from assigned sessions
    const assignedSessions = (presence.assignedSessionIds || []).filter(
      (id) => !sessionIds.includes(id),
    );

    const updatedPresence: PresenceStatus = {
      ...presence,
      activeSessionCount: assignedSessions.length,
      assignedSessionIds: assignedSessions,
      lastSeen: new Date(),
    };

    // Save updated presence
    await this.cacheService.set(key, JSON.stringify(updatedPresence));

    this.logger.debug('Decremented session count for admin', {
      adminId,
      sessionIds, // Log the array
      newCount: updatedPresence.activeSessionCount,
    });

    return updatedPresence.activeSessionCount ?? 0;
  }

  async getAdminSessionCount(adminId: string): Promise<number> {
    const presence = await this.presenceService.getUserPresence(
      adminId,
      'admin',
    );
    return presence?.activeSessionCount ?? 0;
  }

  async getAdminAssignedSessions(adminId: string): Promise<string[]> {
    const presence = await this.presenceService.getUserPresence(
      adminId,
      'admin',
    );
    return presence?.assignedSessionIds ?? [];
  }

  async getAllAdminSessionCounts(): Promise<Record<string, number>> {
    const onlineAdmins = await this.presenceService.getOnlineAdmins();

    const counts: Record<string, number> = {};
    for (const admin of onlineAdmins) {
      counts[admin.userId] = admin.activeSessionCount ?? 0;
    }

    return counts;
  }

  async getAdminWithLeastSessions(
    onlineAdminIds: string[],
  ): Promise<string | null> {
    if (onlineAdminIds.length === 0) return null;

    // Fetch presence for all online admins
    const adminPresences = await Promise.all(
      onlineAdminIds.map(async (adminId) => {
        const presence = await this.presenceService.getUserPresence(
          adminId,
          'admin',
        );
        return {
          adminId,
          sessionCount: presence?.activeSessionCount || 0,
        };
      }),
    );

    // Find admin with minimum session count
    const minAdmin = adminPresences.reduce((min, current) =>
      current.sessionCount < min.sessionCount ? current : min,
    );

    this.logger.debug('Selected admin with least sessions', {
      adminId: minAdmin.adminId,
      sessionCount: minAdmin.sessionCount,
    });

    return minAdmin.adminId;
  }

  async removeSessionAssignment(sessionId: string): Promise<string | null> {
    // Find which admin has this session assigned
    const onlineAdmins = await this.presenceService.getOnlineAdmins();

    for (const admin of onlineAdmins) {
      if (admin.assignedSessionIds?.includes(sessionId)) {
        await this.decrementAdminSessionCount(admin.userId, [sessionId]);

        this.logger.info('Removed session assignment', {
          sessionId,
          adminId: admin.userId,
        });

        return admin.userId;
      }
    }

    this.logger.warn('Session assignment not found for removal', { sessionId });
    return null;
  }

  async isSessionAssigned(sessionId: string): Promise<boolean> {
    const onlineAdmins = await this.presenceService.getOnlineAdmins();

    return onlineAdmins.some((admin) =>
      admin.assignedSessionIds?.includes(sessionId),
    );
  }

  async getAdminForSession(sessionId: string): Promise<PresenceStatus | null> {
    const onlineAdmins = await this.presenceService.getOnlineAdmins();

    const admin = onlineAdmins.find((admin) =>
      admin.assignedSessionIds?.includes(sessionId),
    );

    return admin ?? null;
  }

  async resetAdminSessionCount(adminId: string): Promise<void> {
    const key = `${this.PRESENCE_KEY}:admin:${adminId}`;

    const presenceData = await this.cacheService.get(key);
    if (!presenceData) return;

    const presence: PresenceStatus = JSON.parse(presenceData);

    const updatedPresence: PresenceStatus = {
      ...presence,
      activeSessionCount: 0,
      assignedSessionIds: [],
      lastSeen: new Date(),
    };

    await this.cacheService.set(key, JSON.stringify(updatedPresence));

    this.logger.info('Reset session count for admin', { adminId });
  }

  async resetAllSessionCounts(): Promise<void> {
    const onlineAdmins = await this.presenceService.getOnlineAdmins();

    await Promise.all(
      onlineAdmins.map((admin) => this.resetAdminSessionCount(admin.userId)),
    );

    this.logger.info('Reset all admin session counts');
  }
}
