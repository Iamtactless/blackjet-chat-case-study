-- Purpose: Fix enum type changes for session_participants and sessions tables
-- Context: Migration 0069_bitter_shard.sql attempts to modify enums that may cause issues
-- This script safely handles the enum modifications with proper type casting

-- =============================================================================
-- Step 1: Handle participant_status enum modification
-- =============================================================================

DO $$ 
BEGIN
    -- First, check if participant_status enum exists
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'participant_status') THEN
        -- Store existing values temporarily
        ALTER TABLE session_participants ALTER COLUMN status TYPE text;
        
        -- Drop the old enum
        DROP TYPE participant_status CASCADE;
        RAISE NOTICE 'Dropped old participant_status enum';
    END IF;
    
    -- Create new enum with all required values
    CREATE TYPE participant_status AS ENUM('ONLINE', 'OFFLINE', 'IDLE');
    RAISE NOTICE 'Created new participant_status enum with ONLINE, OFFLINE, IDLE';
    
    -- Convert session_participants status back to enum
    -- Set any invalid values to OFFLINE as default
    UPDATE session_participants 
    SET status = 'OFFLINE' 
    WHERE status NOT IN ('ONLINE', 'OFFLINE', 'IDLE');
    
    ALTER TABLE session_participants 
        ALTER COLUMN status TYPE participant_status 
        USING status::participant_status;
    
    -- Set default
    ALTER TABLE session_participants 
        ALTER COLUMN status SET DEFAULT 'OFFLINE'::participant_status;
    
    RAISE NOTICE 'Updated session_participants.status to use participant_status enum';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error updating participant_status: %', SQLERRM;
        RAISE;
END $$;

-- =============================================================================
-- Step 2: Handle session_status enum - ensure it only has ACTIVE and RESOLVED
-- =============================================================================

DO $$
BEGIN
    -- Check if session_status enum exists
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_status') THEN
        -- Store existing values temporarily
        ALTER TABLE sessions ALTER COLUMN status TYPE text;
        
        -- Drop the old enum
        DROP TYPE session_status CASCADE;
        RAISE NOTICE 'Dropped old session_status enum';
    END IF;
    
    -- Create new enum with correct values
    CREATE TYPE session_status AS ENUM('ACTIVE', 'RESOLVED');
    RAISE NOTICE 'Created new session_status enum with ACTIVE, RESOLVED';
    
    -- Convert sessions status back to enum
    -- Set any invalid values to ACTIVE as default
    UPDATE sessions 
    SET status = 'ACTIVE' 
    WHERE status NOT IN ('ACTIVE', 'RESOLVED');
    
    ALTER TABLE sessions 
        ALTER COLUMN status TYPE session_status 
        USING status::session_status;
    
    -- Set default
    ALTER TABLE sessions 
        ALTER COLUMN status SET DEFAULT 'ACTIVE'::session_status;
    
    RAISE NOTICE 'Updated sessions.status to use session_status enum';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error updating session_status: %', SQLERRM;
        RAISE;
END $$;

-- =============================================================================
-- Step 3: Handle chat_status enum - add IDLE if needed
-- =============================================================================

DO $$ 
BEGIN
    -- Check if chat_status enum exists
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'chat_status') THEN
        -- Check if IDLE already exists
        IF NOT EXISTS (
            SELECT 1 FROM pg_enum 
            WHERE enumlabel = 'IDLE' 
            AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'chat_status')
        ) THEN
            -- Add IDLE to existing enum
            ALTER TYPE chat_status ADD VALUE 'IDLE';
            RAISE NOTICE 'Added IDLE to chat_status enum';
        ELSE
            RAISE NOTICE 'IDLE already exists in chat_status enum';
        END IF;
    ELSE
        RAISE NOTICE 'chat_status enum does not exist, skipping';
    END IF;
END $$;

-- =============================================================================
-- Step 4: Add missing columns to session_participants if they don't exist
-- =============================================================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'session_participants' 
        AND column_name = 'public_user_identifier'
    ) THEN
        ALTER TABLE session_participants 
            ADD COLUMN public_user_identifier varchar(255);
        RAISE NOTICE 'Added public_user_identifier column';
    ELSE
        RAISE NOTICE 'public_user_identifier column already exists';
    END IF;
END $$;

-- =============================================================================
-- Step 5: Set default and NOT NULL constraint on last_activity_at
-- =============================================================================

DO $$
BEGIN
    -- Set default value for existing NULL records
    UPDATE sessions 
    SET last_activity_at = COALESCE(last_activity_at, created_at, NOW())
    WHERE last_activity_at IS NULL;
    
    -- Set default for future records
    ALTER TABLE sessions 
        ALTER COLUMN last_activity_at SET DEFAULT NOW();
    
    -- Set NOT NULL constraint
    ALTER TABLE sessions 
        ALTER COLUMN last_activity_at SET NOT NULL;
    
    RAISE NOTICE 'Updated last_activity_at with default and NOT NULL constraint';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error updating last_activity_at: %', SQLERRM;
        RAISE;
END $$;

-- =============================================================================
-- Step 6: Drop deprecated columns if they exist
-- =============================================================================

-- Drop columns from session_participants
DO $$
DECLARE
    cols text[] := ARRAY[
        'last_seen_message_id',
        'entered_supervisor_mode',
        'presence_status',
        'last_presence_update'
    ];
    col text;
BEGIN
    FOREACH col IN ARRAY cols
    LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'session_participants' 
            AND column_name = col
        ) THEN
            EXECUTE format('ALTER TABLE session_participants DROP COLUMN %I', col);
            RAISE NOTICE 'Dropped % column from session_participants', col;
        END IF;
    END LOOP;
END $$;

-- Drop columns from sessions
DO $$
DECLARE
    cols text[] := ARRAY[
        'resolved_at',
        'resolved_by',
        'admin_last_activity_at',
        'admin_inactivity_reassigned_at',
        'admin_disconnected_at',
        'end_chat_response',
        'reassigned_at',
        'reassigned_from',
        'reassigned_reason'
    ];
    col text;
BEGIN
    FOREACH col IN ARRAY cols
    LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'sessions' 
            AND column_name = col
        ) THEN
            EXECUTE format('ALTER TABLE sessions DROP COLUMN %I', col);
            RAISE NOTICE 'Dropped % column from sessions', col;
        END IF;
    END LOOP;
END $$;

-- =============================================================================
-- Step 7: Drop deprecated indexes if they exist
-- =============================================================================

DROP INDEX IF EXISTS idx_session_participants_presence_status;
DROP INDEX IF EXISTS idx_session_participants_presence_update;

-- =============================================================================
-- Step 8: Drop unused enum types
-- =============================================================================

DO $$
BEGIN
    -- Drop presence_status enum if exists and not used
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'presence_status') THEN
        DROP TYPE presence_status CASCADE;
        RAISE NOTICE 'Dropped presence_status enum';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not drop presence_status enum (may be in use): %', SQLERRM;
END $$;

-- =============================================================================
-- Completion message
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Migration fix completed successfully!';
    RAISE NOTICE '========================================';
END $$;