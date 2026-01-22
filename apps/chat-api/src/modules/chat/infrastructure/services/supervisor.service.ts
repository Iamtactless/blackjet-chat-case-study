import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SUPERVISOR_PERMISSION } from '../../domain/constants/permission.constants';

import { AdminPermissionService } from './admin-permission.service';
import { PresenceService, PresenceStatus } from './presence.service';

/**
 * Service for managing supervisor-specific logic.
 * Supervisors are admins with `chat-supervision` write access permission.
 *
 * Key behaviors:
 * - Supervisors should NOT be auto-assigned to sessions
 * - Supervisors can view ALL active sessions
 * - Supervisors can view chat history for ANY session
 * - Supervisors receive `supervisor_session_list_update` events
 */
@Injectable()
export class SupervisorService {
  private readonly logger = new Logger(SupervisorService.name);

  constructor(
    private readonly adminPermissionService: AdminPermissionService,
    private readonly presenceService: PresenceService,
  ) {}

  /**
   * Check if an admin is a supervisor (has chat-supervision write permission)
   */
  async isSupervisor(adminId: string): Promise<boolean> {
    try {
      const hasSupervisorPermission =
        await this.adminPermissionService.hasPermission(
          adminId,
          SUPERVISOR_PERMISSION,
          'write',
        );

      this.logger.debug('Checked supervisor status', {
        adminId,
        isSupervisor: hasSupervisorPermission,
      });

      return hasSupervisorPermission;
    } catch (error) {
      this.logger.error('Failed to check supervisor status', {
        adminId,
        error,
      });
      return false;
    }
  }

  /**
   * Check if an admin is a supervisor using cached presence data
   * This is more efficient when presence data is already available
   */
  isSupervisorFromPresence(presence: PresenceStatus): boolean {
    if (!presence.permissions) {
      return false;
    }

    const supervisorPermission = presence.permissions.find(
      (p) => p.featureId === SUPERVISOR_PERMISSION,
    );

    return supervisorPermission?.permission === 'write';
  }

  /**
   * Get all online supervisors
   */
  async getOnlineSupervisors(): Promise<PresenceStatus[]> {
    try {
      const onlineAdmins = await this.presenceService.getOnlineAdmins();
      const supervisors = onlineAdmins.filter((admin) =>
        this.isSupervisorFromPresence(admin),
      );

      this.logger.debug('Retrieved online supervisors', {
        totalOnlineAdmins: onlineAdmins.length,
        supervisorCount: supervisors.length,
        supervisorIds: supervisors.map((s) => s.userId),
      });

      return supervisors;
    } catch (error) {
      this.logger.error('Failed to get online supervisors', { error });
      return [];
    }
  }

  /**
   * Get online admins excluding supervisors (for session assignment)
   * This ensures supervisors are never auto-assigned to sessions
   */
  async getOnlineAdminsExcludingSupervisors(
    excludeAdminIds?: string[],
  ): Promise<PresenceStatus[]> {
    try {
      const onlineAdmins = await this.presenceService.getOnlineAdmins(
        excludeAdminIds,
      );

      // Filter out supervisors
      const nonSupervisorAdmins = onlineAdmins.filter(
        (admin) => !this.isSupervisorFromPresence(admin),
      );

      this.logger.debug('Retrieved online admins excluding supervisors', {
        totalOnlineAdmins: onlineAdmins.length,
        nonSupervisorCount: nonSupervisorAdmins.length,
        excludedSupervisorCount:
          onlineAdmins.length - nonSupervisorAdmins.length,
      });

      return nonSupervisorAdmins;
    } catch (error) {
      this.logger.error('Failed to get online admins excluding supervisors', {
        error,
      });
      return [];
    }
  }

  /**
   * Get supervisor IDs from a list of admin IDs
   */
  async filterSupervisorIds(adminIds: string[]): Promise<string[]> {
    const supervisorIds: string[] = [];

    for (const adminId of adminIds) {
      const isSupervisor = await this.isSupervisor(adminId);
      if (isSupervisor) {
        supervisorIds.push(adminId);
      }
    }

    return supervisorIds;
  }

  /**
   * Get non-supervisor IDs from a list of admin IDs
   */
  async filterNonSupervisorIds(adminIds: string[]): Promise<string[]> {
    const nonSupervisorIds: string[] = [];

    for (const adminId of adminIds) {
      const isSupervisor = await this.isSupervisor(adminId);
      if (!isSupervisor) {
        nonSupervisorIds.push(adminId);
      }
    }

    return nonSupervisorIds;
  }
}
