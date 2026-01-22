import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  text,
  boolean,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const cleanupStatusEnum = pgEnum('cleanup_status', [
  'SUCCESS',
  'FAILED',
  'PARTIAL',
  'DRY_RUN',
]);

export const cleanupOperationTypeEnum = pgEnum('cleanup_operation_type', [
  'BATCH_CLEANUP',
  'SESSION_DELETION',
  'SUMMARY',
]);

export const cleanupTriggerEnum = pgEnum('cleanup_trigger', ['SCHEDULED', 'MANUAL', 'SYSTEM']);

export const publicSessionCleanupLogs = pgTable(
  'public_session_cleanup_logs',
  {
    id: uuid('id').primaryKey(),
    executionId: uuid('execution_id').notNull(),
    sessionId: uuid('session_id'), // Removed foreign key constraint
    sessionExists: boolean('session_exists').notNull().default(true), // Track if session was found
    status: cleanupStatusEnum('status').notNull(),
    operationType: cleanupOperationTypeEnum('operation_type').notNull(),

    // Enhanced Metrics
    retentionDays: integer('retention_days'),
    batchSize: integer('batch_size'),
    totalSessionsFound: integer('total_sessions_found'),
    totalSessionsDeleted: integer('total_sessions_deleted'),
    totalSessionsFailed: integer('total_sessions_failed'),

    // Performance Metrics
    executionTimeMs: integer('execution_time_ms'),
    averageSessionTimeMs: integer('average_session_time_ms'), // Avg time per session
    slowestSessionTimeMs: integer('slowest_session_time_ms'), // Slowest session cleanup
    fastestSessionTimeMs: integer('fastest_session_time_ms'), // Fastest session cleanup
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),

    // Resource Usage Metrics
    memoryUsageMb: integer('memory_usage_mb'), // Memory usage during cleanup
    cpuUsagePercent: integer('cpu_usage_percent'), // CPU usage percentage
    databaseConnectionCount: integer('db_connection_count'), // DB connections used

    // Session Analytics
    sessionAgeDistribution: jsonb('session_age_distribution'), // Age distribution of cleaned sessions
    errorCategory: text('error_category'), // Categorized error type
    retryAttempts: integer('retry_attempts').default(0), // Number of retry attempts

    // Enhanced Information
    sessionMetadata: jsonb('session_metadata'), // Complete session snapshot
    deletionDetails: jsonb('deletion_details'), // Detailed breakdown of what was deleted
    errorDetails: jsonb('error_details'), // Enhanced error information
    configuration: jsonb('configuration'), // Cleanup configuration
    performanceSnapshot: jsonb('performance_snapshot'), // System performance during cleanup
    cleanupContext: jsonb('cleanup_context'), // Additional context for analysis

    // Audit and Monitoring
    triggeredBy: cleanupTriggerEnum('triggered_by').notNull(),
    environment: text('environment').default('production'), // Environment info
    version: text('version').default('1.0.0'), // Cleanup service version
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    // Basic indexes
    index('idx_public_session_cleanup_logs_execution_id').on(table.executionId),
    index('idx_public_session_cleanup_logs_session_id').on(table.sessionId),
    index('idx_public_session_cleanup_logs_status').on(table.status),
    index('idx_public_session_cleanup_logs_operation_type').on(table.operationType),
    index('idx_public_session_cleanup_logs_started_at').on(table.startedAt),
    index('idx_public_session_cleanup_logs_created_at').on(table.createdAt),
    index('idx_public_session_cleanup_logs_triggered_by').on(table.triggeredBy),

    // Analytics indexes
    index('idx_public_session_cleanup_logs_status_operation').on(table.status, table.operationType),
    index('idx_public_session_cleanup_logs_execution_status').on(table.executionId, table.status),
    index('idx_public_session_cleanup_logs_error_category').on(table.errorCategory),
    index('idx_public_session_cleanup_logs_session_exists').on(table.sessionExists),
    index('idx_public_session_cleanup_logs_environment').on(table.environment),

    // Time-based analytics indexes
    index('idx_public_session_cleanup_logs_status_created').on(table.status, table.createdAt),
    index('idx_public_session_cleanup_logs_performance_created').on(
      table.executionTimeMs,
      table.createdAt,
    ),

    // Composite index for performance analysis
    index('idx_public_session_cleanup_logs_status_performance').on(
      table.status,
      table.executionTimeMs,
      table.createdAt,
    ),
  ],
);

export const publicSessionCleanupLogsRelations = relations(publicSessionCleanupLogs, () => ({
  // No relations since we removed foreign key constraint
  // Session data is stored directly in sessionMetadata JSON field
}));

export const insertPublicSessionCleanupLogSchema = createInsertSchema(publicSessionCleanupLogs);
export const selectPublicSessionCleanupLogSchema = createSelectSchema(publicSessionCleanupLogs);

export type PublicSessionCleanupLog = typeof publicSessionCleanupLogs.$inferSelect;
export type NewPublicSessionCleanupLog = typeof publicSessionCleanupLogs.$inferInsert;
