import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { MainDrizzleTransactionScope } from '@blackjet/database';

import { GetAdminSessionListRequestDto } from '../../presentation/dtos/get-admin-session-list.dto';
import { SessionRepository } from '../repositories/session.repository';
import { AdminRepository } from '../repositories/admin.repository';
import {
  AdminParticipantRow,
  SessionListRow,
  SupervisorSessionListRow,
} from '../../domain/types/session-list.type';
import { Admin } from '../../domain/entities/admin.entity';
import { GetSupervisorSessionListRequestDto } from '../../presentation/dtos/get-supervisor-session-list.dto';
import { SessionParticipantRepository } from '../repositories/session-participant.repository';
import {
  APP_VARIABLE_DEFAULT_VALUES,
  APP_VARIABLE_NAMES,
} from '../../domain/constants/chat.constants';
import { AppVariableRepository } from '../repositories/app-variable.repository';

export interface GetAdminSessionListResult {
  sessions: SessionListRow[];
  total: number;
  adminInfoMap: Map<string, Admin>;
}

export interface GetSupervisorSessionListResult {
  sessions: SupervisorSessionListRow[];
  total: number;
  adminParticipantsMap: Map<string, AdminParticipantRow[]>;
}

@Injectable()
export class AdminSessionManagementService {
  private readonly logger = new Logger(AdminSessionManagementService.name);

  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly adminRepository: AdminRepository,
    private readonly sessionParticipantRepository: SessionParticipantRepository,
    private readonly appVariableRepository: AppVariableRepository,
  ) {}

  async getAdminSessionList(
    adminId: string,
    payload: GetAdminSessionListRequestDto,
    tx?: MainDrizzleTransactionScope,
  ): Promise<GetAdminSessionListResult> {
    this.logger.info(`Getting sessions for admin`, { adminId, payload });

    const appVariable = await this.appVariableRepository.findByName(
      APP_VARIABLE_NAMES.ADMIN_CHAT_HISTORY_LOOKBACK_DAYS,
    );

    const lookbackDays = appVariable?.value ? parseInt(appVariable.value) : NaN;
    const effectiveLookbackDays =
      typeof payload.lookbackDays === 'number'
        ? payload.lookbackDays
        : !isNaN(lookbackDays)
        ? lookbackDays
        : APP_VARIABLE_DEFAULT_VALUES.ADMIN_CHAT_HISTORY_LOOKBACK_DAYS;

    const { sessions, total } =
      await this.sessionRepository.findSessionsWithDetailByAdminId(
        adminId,
        { ...payload, lookbackDays: effectiveLookbackDays },
        tx,
      );

    this.logger.info(`Retrieved ${sessions.length} sessions for admin`, {
      adminId,
      total,
    });

    // Fetch admin info
    const allAdminIds = new Set<string>();
    sessions.forEach((row) => {
      if (row.assignedAdminIds && Array.isArray(row.assignedAdminIds)) {
        row.assignedAdminIds.forEach((id) => allAdminIds.add(id));
      }
    });

    let adminInfoMap = new Map<string, Admin>();
    if (allAdminIds.size > 0) {
      const adminRows = await this.adminRepository.findByIds(
        Array.from(allAdminIds),
      );
      adminInfoMap = new Map(adminRows.map((a) => [a.id, a]));
    }

    return {
      sessions,
      total,
      adminInfoMap,
    };
  }

  async getSupervisorSessionList(
    adminId: string,
    payload: GetSupervisorSessionListRequestDto,
    tx?: MainDrizzleTransactionScope,
  ): Promise<GetSupervisorSessionListResult> {
    this.logger.info(`Getting sessions for supervisor`, { payload, adminId });

    const { sessions, total } =
      await this.sessionRepository.findSupervisorSessionsWithDetail(
        adminId,
        payload,
        tx,
      );

    this.logger.info(`Retrieved ${sessions.length} sessions for supervisor`, {
      total,
    });

    const sessionIds = sessions.map((row) => row.sessionId);
    const adminParticipants =
      await this.sessionParticipantRepository.findAdminParticipants(sessionIds);
    const adminParticipantsMap = new Map<string, AdminParticipantRow[]>();
    for (const admin of adminParticipants) {
      if (!admin.adminId) continue;

      const existing = adminParticipantsMap.get(admin.sessionId) ?? [];
      existing.push({
        sessionId: admin.sessionId,
        adminId: admin.adminId,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        joinedAt: admin.joinedAt,
      });
      adminParticipantsMap.set(admin.sessionId, existing);
    }

    return {
      sessions,
      total,
      adminParticipantsMap,
    };
  }
}
