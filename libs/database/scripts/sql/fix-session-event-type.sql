-- Purpose: Fix session_event_type enum to use uppercase values
-- Context: Schema was updated to use uppercase enum values (e.g., USER_JOIN instead of user_join)
-- This script safely migrates existing data and recreates the enum

-- =============================================================================
-- Step 1: Check current enum values and show what will be migrated
-- =============================================================================

DO $$
DECLARE
    event_count record;
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Current session_events data by event_type:';
    RAISE NOTICE '========================================';

    -- Show current distribution of event types
    FOR event_count IN
        SELECT event_type, COUNT(*) as count
        FROM session_events
        GROUP BY event_type
        ORDER BY count DESC
    LOOP
        RAISE NOTICE 'Event Type: % - Count: %', event_count.event_type, event_count.count;
    END LOOP;

    RAISE NOTICE '========================================';
END $$;

-- =============================================================================
-- Step 2: Backup session_events to a temporary table (safety measure)
-- =============================================================================

DO $$
BEGIN
    -- Drop temp table if it exists from previous run
    DROP TABLE IF EXISTS session_events_backup_temp;

    -- Create backup
    CREATE TABLE session_events_backup_temp AS
    SELECT * FROM session_events;

    RAISE NOTICE 'Created backup table: session_events_backup_temp with % rows',
        (SELECT COUNT(*) FROM session_events_backup_temp);
END $$;

-- =============================================================================
-- Step 3: Convert session_events.event_type to text temporarily
-- =============================================================================

DO $$
BEGIN
    -- Check if session_events table exists and has event_type column
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'session_events'
        AND column_name = 'event_type'
    ) THEN
        ALTER TABLE session_events ALTER COLUMN event_type TYPE text;
        RAISE NOTICE 'Converted session_events.event_type to text type';
    ELSE
        RAISE NOTICE 'session_events.event_type column does not exist, skipping';
    END IF;
END $$;

-- =============================================================================
-- Step 4: Update existing values to uppercase format
-- =============================================================================

DO $$
DECLARE
    updated_count integer;
BEGIN
    -- Map old lowercase values to new uppercase values
    UPDATE session_events SET event_type = 'TEXT' WHERE event_type IN ('text', 'TEXT');
    UPDATE session_events SET event_type = 'ATTACHMENT' WHERE event_type IN ('attachment', 'ATTACHMENT');
    UPDATE session_events SET event_type = 'USER_JOIN' WHERE event_type IN ('user_join', 'USER_JOIN');
    UPDATE session_events SET event_type = 'USER_LEFT' WHERE event_type IN ('user_left', 'USER_LEFT');
    UPDATE session_events SET event_type = 'ADMIN_JOINED' WHERE event_type IN ('admin_joined', 'admin_join', 'ADMIN_JOINED');
    UPDATE session_events SET event_type = 'ADMIN_LEFT' WHERE event_type IN ('admin_left', 'ADMIN_LEFT');
    UPDATE session_events SET event_type = 'END_CHAT_INITIATED' WHERE event_type IN ('end_chat_initiated', 'END_CHAT_INITIATED');
    UPDATE session_events SET event_type = 'END_CHAT_CANCELED' WHERE event_type IN ('end_chat_canceled', 'end_chat_cancelled', 'END_CHAT_CANCELED');
    UPDATE session_events SET event_type = 'END_CHAT_SESSION' WHERE event_type IN ('end_chat_session', 'session_ended', 'END_CHAT_SESSION');
    UPDATE session_events SET event_type = 'SYSTEM_MESSAGE' WHERE event_type IN ('system_message', 'system', 'SYSTEM_MESSAGE');

    GET DIAGNOSTICS updated_count = ROW_COUNT;

    RAISE NOTICE 'Updated % rows to new uppercase event_type values', updated_count;

    -- Check for any unmapped values
    PERFORM event_type
    FROM session_events
    WHERE event_type NOT IN (
        'TEXT', 'ATTACHMENT', 'USER_JOIN', 'USER_LEFT',
        'ADMIN_JOINED', 'ADMIN_LEFT', 'END_CHAT_INITIATED',
        'END_CHAT_CANCELED', 'END_CHAT_SESSION', 'SYSTEM_MESSAGE'
    )
    LIMIT 1;

    IF FOUND THEN
        RAISE WARNING 'Found unmapped event_type values! Please check:';
        FOR updated_count IN
            SELECT DISTINCT event_type
            FROM session_events
            WHERE event_type NOT IN (
                'TEXT', 'ATTACHMENT', 'USER_JOIN', 'USER_LEFT',
                'ADMIN_JOINED', 'ADMIN_LEFT', 'END_CHAT_INITIATED',
                'END_CHAT_CANCELED', 'END_CHAT_SESSION', 'SYSTEM_MESSAGE'
            )
        LOOP
            RAISE WARNING '  - Unmapped value: %', updated_count;
        END LOOP;
    ELSE
        RAISE NOTICE 'All event_type values have been successfully mapped';
    END IF;
END $$;

-- =============================================================================
-- Step 5: Drop old enum and create new one with uppercase values
-- =============================================================================

DO $$
BEGIN
    -- Drop the old enum type if it exists
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_event_type') THEN
        DROP TYPE session_event_type CASCADE;
        RAISE NOTICE 'Dropped old session_event_type enum';
    END IF;

    -- Create new enum with uppercase values matching the schema
    CREATE TYPE session_event_type AS ENUM(
        'TEXT',
        'ATTACHMENT',
        'USER_JOIN',
        'USER_LEFT',
        'ADMIN_JOINED',
        'ADMIN_LEFT',
        'END_CHAT_INITIATED',
        'END_CHAT_CANCELED',
        'END_CHAT_SESSION',
        'SYSTEM_MESSAGE'
    );

    RAISE NOTICE 'Created new session_event_type enum with uppercase values';
END $$;

-- =============================================================================
-- Step 6: Convert session_events.event_type back to enum type
-- =============================================================================

DO $$
BEGIN
    -- Convert column back to enum type
    ALTER TABLE session_events
        ALTER COLUMN event_type TYPE session_event_type
        USING event_type::session_event_type;

    -- Set NOT NULL constraint
    ALTER TABLE session_events
        ALTER COLUMN event_type SET NOT NULL;

    RAISE NOTICE 'Converted session_events.event_type back to session_event_type enum';
END $$;

-- =============================================================================
-- Step 7: Verify migration
-- =============================================================================

DO $$
DECLARE
    event_count record;
    total_count integer;
    backup_count integer;
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Migration Verification:';
    RAISE NOTICE '========================================';

    -- Count total rows
    SELECT COUNT(*) INTO total_count FROM session_events;
    SELECT COUNT(*) INTO backup_count FROM session_events_backup_temp;

    RAISE NOTICE 'Original row count: %', backup_count;
    RAISE NOTICE 'Current row count: %', total_count;

    IF total_count = backup_count THEN
        RAISE NOTICE '✓ Row count matches - no data loss';
    ELSE
        RAISE WARNING '✗ Row count mismatch! Check data integrity';
    END IF;

    RAISE NOTICE '----------------------------------------';
    RAISE NOTICE 'New event_type distribution:';

    FOR event_count IN
        SELECT event_type, COUNT(*) as count
        FROM session_events
        GROUP BY event_type
        ORDER BY count DESC
    LOOP
        RAISE NOTICE '  %: %', event_count.event_type, event_count.count;
    END LOOP;

    RAISE NOTICE '========================================';
END $$;

-- =============================================================================
-- Step 8: Cleanup (optional - comment out to keep backup)
-- =============================================================================

-- Uncomment the following lines to drop the backup table after verification:
-- DO $$
-- BEGIN
--     DROP TABLE IF EXISTS session_events_backup_temp;
--     RAISE NOTICE 'Dropped backup table: session_events_backup_temp';
-- END $$;

-- =============================================================================
-- Completion message
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '✓ Migration completed successfully!';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Verify the data looks correct';
    RAISE NOTICE '2. Run your application to test';
    RAISE NOTICE '3. If everything works, uncomment Step 8 to drop backup';
    RAISE NOTICE '4. Run: pnpm db:generate to update Drizzle schema';
    RAISE NOTICE '5. Run: pnpm db:migrate to apply pending migrations';
    RAISE NOTICE '';
END $$;
