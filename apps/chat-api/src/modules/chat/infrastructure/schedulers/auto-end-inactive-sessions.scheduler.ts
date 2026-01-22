import { Logger } from '@blackjet/logger';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Cron, SchedulerRegistry } from '@nestjs/schedule';

import { AutoEndInactiveSessionsUseCase } from '~/modules/chat/application/use-cases/auto-end-inactive-sessions/auto-end-inactive-sessions.use-case';
import { DEFAULT_TIMEZONE } from '~/modules/chat/domain/constants/chat.constants';
import {
  SCHEDULER_DEFAULT_TIMES,
  SCHEDULER_NAMES,
} from '~/modules/chat/domain/constants/scheduler.constants';
import { ConfigService } from '~/shared/config/config.service';

@Injectable()
export class AutoEndInactiveSessionsScheduler implements OnModuleDestroy {
  private readonly logger = new Logger(AutoEndInactiveSessionsScheduler.name);

  constructor(
    private readonly autoEndInactiveSessionsUseCase: AutoEndInactiveSessionsUseCase,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {
    this.logger.info('Auto-end inactive sessions scheduler initialized', {
      enabled: this.isEnabled(),
    });
  }

  private isEnabled(): boolean {
    return this.configService.get('ENABLE_AUTO_END_INACTIVE_SESSIONS_CRON');
  }

  onModuleDestroy(): void {
    try {
      const job = this.schedulerRegistry.getCronJob(
        SCHEDULER_NAMES.AUTO_END_INACTIVE_SESSIONS,
      );
      if (job) {
        job.stop();
        this.schedulerRegistry.deleteCronJob(
          SCHEDULER_NAMES.AUTO_END_INACTIVE_SESSIONS,
        );
        this.logger.info('Auto-end inactive sessions cron job stopped');
      }
    } catch {
      // Job might not exist if it was never registered
    }
  }

  @Cron(
    process.env.AUTO_END_INACTIVE_SESSIONS_CRON_SCHEDULE ||
      SCHEDULER_DEFAULT_TIMES.AUTO_END_INACTIVE_SESSIONS,
    {
      name: SCHEDULER_NAMES.AUTO_END_INACTIVE_SESSIONS,
      timeZone: DEFAULT_TIMEZONE,
    },
  )
  async handleAutoEndInactiveSessions(): Promise<void> {
    if (!this.isEnabled()) {
      this.logger.debug(
        'Auto-end inactive sessions cron is disabled, skipping execution',
      );
      return;
    }

    this.logger.info('Starting auto-end inactive sessions cron job');

    try {
      const startTime = Date.now();
      const result = await this.autoEndInactiveSessionsUseCase.execute();
      const duration = Date.now() - startTime;

      this.logger.info('Completed auto-end inactive sessions cron job', {
        ...result,
        duration: `${duration}ms`,
      });

      if (result.failed > 0) {
        this.logger.warn('Some sessions failed to auto-end', {
          failed: result.failed,
          total: result.total,
          successRate: `${((result.success / result.total) * 100).toFixed(2)}%`,
        });
      }
    } catch (error) {
      this.logger.error(
        'Failed to execute auto-end inactive sessions cron job',
        {
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        },
      );
    }
  }

  async triggerManual(): Promise<void> {
    this.logger.info('Manually triggering auto-end inactive sessions process');
    await this.autoEndInactiveSessionsUseCase.execute();
  }
}
