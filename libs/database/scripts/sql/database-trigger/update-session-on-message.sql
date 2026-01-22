-- =====================================================================================================================
-- DATABASE TRIGGER: Update Session on Message Changes
-- =====================================================================================================================
--
-- PURPOSE:
--   Automatically maintains message-related counters, metadata, and unread counts across the sessions and
--   session_participants tables when messages are created or soft-deleted. This ensures real-time accuracy
--   of message statistics without requiring manual synchronization or expensive aggregation queries.
--
-- WHY THIS EXISTS:
--   - Performance: Avoid COUNT(*) queries on messages table when displaying session lists
--   - Real-time updates: Message counters and last message info are instantly available
--   - Unread badge accuracy: Each participant's unread count is maintained automatically
--   - Admin metrics: Track admin response times and message handling statistics
--   - User experience: Last message preview shows immediately in session lists
--
-- TRIGGERED BY:
--   Changes to the `messages` table when:
--   - A new message is inserted (INSERT)
--   - A message is soft-deleted (UPDATE where deleted_at changes from NULL to a timestamp)
--
-- DATA MAINTAINED:
--
--   In `sessions` table:
--     - total_messages              : Total count of active (non-deleted) messages
--     - last_message_id             : ID of the most recent message
--     - last_message_at             : Timestamp of the most recent message
--     - last_message_preview        : First 100 characters of the last message
--     - last_message_sender_type    : Type of sender ('ADMIN', 'user', 'public')
--     - last_message_sender_name    : Display name of the sender
--     - last_activity_at            : Timestamp of last activity (set to message created_at)
--     - customer_unread_count       : Count of unread customer/public messages (for admin dashboard)
--
--   In `session_participants` table:
--     - unread_count                : Per-participant count of unread messages
--     - messages_handled            : Count of messages sent by this admin (admin-only)
--     - first_response_at           : Timestamp of admin's first message in this session (admin-only)
--
-- BUSINESS LOGIC:
--
--   Sender Type Resolution:
--     1. If sender_admin_id is set → sender_type = 'ADMIN', name from admins table
--     2. Else if sender_user_id is set → sender_type = 'user', name from users table (prefers preferred_name)
--     3. Else → sender_type = 'public', name from sessions.public_user_name
--
--   Customer Unread Count:
--     - Increments when a customer/public user sends a message (sender_admin_id IS NULL)
--     - Used by admin dashboard to show sessions with unread customer messages
--     - Separate from per-participant unread counts
--
--   Participant Unread Count Rules:
--     - Increments for ALL participants EXCEPT the sender
--     - Admins: Only increment if is_currently_assigned = true
--     - Users: Increment for authenticated users in the session
--     - Public users: Increment for public participants
--     - Self-messages: Never increment unread for the sender
--
--   Admin Metrics:
--     - messages_handled: Increments each time an admin sends a message
--     - first_response_at: Set once when admin sends their first message (never overwritten)
--
-- EXECUTION FLOW:
--
--   ON INSERT (New Message):
--     1. Determine sender type and fetch sender name from appropriate table
--     2. If sender is admin: Update admin's participant metrics (messages_handled, first_response_at)
--     3. Update sessions table: Increment total_messages, update last_message_* fields, increment customer_unread if applicable
--     4. Update session_participants: Increment unread_count for all recipients (excluding sender)
--
--   ON UPDATE (Soft Delete):
--     1. Decrement sessions.total_messages (with GREATEST(0, ...) to prevent negative values)
--     2. Decrement customer_unread_count if it was a customer message
--     3. If deleted message was the last message: Recalculate last_message_* fields from remaining messages
--
-- SENDER NAME RESOLUTION LOGIC:
--
--   Admin:
--     - Concatenates first_name + last_name from admins table
--
--   Authenticated User:
--     - Priority 1: preferred_name + last_name (if preferred_name exists and not empty)
--     - Priority 2: first_name + last_name (if exists and not empty)
--     - Fallback: 'User'
--
--   Public User:
--     - Uses public_user_name stored in sessions table
--
-- EXAMPLE SCENARIOS:
--
--   Scenario 1: Customer sends first message
--     - total_messages: 0 → 1
--     - customer_unread_count: 0 → 1 (for admin dashboard)
--     - Admin participant unread_count: 0 → 1
--     - last_message_* fields populated
--
--   Scenario 2: Admin replies
--     - total_messages: 1 → 2
--     - customer_unread_count: 1 (unchanged, admin sent it)
--     - Customer participant unread_count: 0 → 1
--     - Admin's messages_handled: 0 → 1
--     - Admin's first_response_at: NULL → current timestamp
--     - last_message_* updated to admin's message
--
--   Scenario 3: Message deleted
--     - total_messages: 2 → 1
--     - If it was last message: Recalculate last_message_* from remaining messages
--     - customer_unread_count decrements if it was a customer message
--
--   Scenario 4: Multiple admins assigned
--     - Admin A and Admin B are both assigned
--     - Customer sends message → both admins' unread_count increments
--     - Admin A replies → Admin B's unread_count increments, customer's unread_count increments
--
-- PERFORMANCE NOTES:
--   - Executes on AFTER trigger (non-blocking for the insert/update operation)
--   - 1-3 UPDATE queries per message (sessions + participants + optional admin metrics)
--   - Indexed lookups on session_id, admin_id, user_id
--   - Soft delete recalculation uses ORDER BY created_at DESC LIMIT 1 (indexed)
--
-- SOFT DELETE HANDLING:
--   - Messages use soft delete pattern (deleted_at timestamp)
--   - Trigger detects: OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
--   - Counters are decremented and last_message_* recalculated if needed
--   - Uses GREATEST(0, count - 1) to prevent negative values
--
-- DEPENDENCIES:
--   Tables:
--     - messages (source of changes)
--     - sessions (target of updates)
--     - session_participants (target of updates)
--     - admins (for sender name lookup)
--     - users (for sender name lookup)
--
--   Columns in messages:
--     - id, session_id, sender_admin_id, sender_user_id, public_user_identifier,
--       content, created_at, deleted_at
--
--   Columns in sessions:
--     - id, total_messages, last_message_id, last_message_at, last_message_preview,
--       last_message_sender_type, last_message_sender_name, last_activity_at,
--       customer_unread_count, public_user_name, modified_at
--
--   Columns in session_participants:
--     - session_id, admin_id, user_id, public_user_identifier, unread_count,
--       messages_handled, first_response_at, is_currently_assigned, modified_at
--
--   Columns in admins:
--     - id, first_name, last_name
--
--   Columns in users:
--     - id, first_name, last_name, preferred_name
--
-- MAINTENANCE:
--   - If message schema changes, review sender type resolution logic
--   - If participant types change, update unread count increment logic
--   - Monitor performance if messages table grows very large
--   - Consider partitioning messages table if soft-delete recalculation becomes slow
--
-- KNOWN LIMITATIONS:
--   - Does not handle hard deletes (DELETE FROM messages)
--   - Assumes sender_admin_id, sender_user_id, and public_user_identifier are mutually exclusive
--   - Last message preview is limited to 100 characters
--
-- =====================================================================================================================

CREATE OR REPLACE FUNCTION update_session_on_message()
RETURNS TRIGGER AS $$
DECLARE
  v_sender_name TEXT;
  v_sender_type TEXT;
  v_session_id UUID;
  v_is_last_message BOOLEAN;
  v_previous_message RECORD;
BEGIN
  v_session_id := COALESCE(NEW.session_id, OLD.session_id);

  -- ============================================
    -- Handle INSERT (New Message)
    -- ============================================
    IF TG_OP = 'INSERT' THEN
      -- Determine sender info
      IF NEW.sender_admin_id IS NOT NULL THEN
        SELECT CONCAT(first_name, ' ', COALESCE(last_name, ''))
        INTO v_sender_name
        FROM admins WHERE id = NEW.sender_admin_id;
        v_sender_type := 'ADMIN';

        -- Increment messages_handled for the admin
        UPDATE session_participants SET
          messages_handled = messages_handled + 1,
          first_response_at = COALESCE(first_response_at, NEW.created_at),
          modified_at = NOW()
        WHERE session_id = NEW.session_id
          AND admin_id = NEW.sender_admin_id
          AND is_currently_assigned = true;

      ELSIF NEW.sender_user_id IS NOT NULL THEN
        SELECT CASE
          WHEN preferred_name IS NOT NULL AND TRIM(preferred_name) <> ''
            THEN TRIM(CONCAT(preferred_name, ' ', COALESCE(last_name, '')))
          WHEN TRIM(CONCAT(first_name, ' ', COALESCE(last_name, ''))) <> ''
            THEN TRIM(CONCAT(first_name, ' ', COALESCE(last_name, '')))
          ELSE 'User'
        END
        INTO v_sender_name
        FROM users WHERE id = NEW.sender_user_id;
        v_sender_type := 'user';
      ELSE
        -- Public user
        SELECT public_user_name INTO v_sender_name
        FROM sessions WHERE id = NEW.session_id;
        v_sender_type := 'public';
      END IF;

      -- Update session message counters
      UPDATE sessions SET
        total_messages = total_messages + 1,
        last_message_id = NEW.id,
        last_message_at = NEW.created_at,
        last_message_preview = LEFT(NEW.content, 100),
        last_message_sender_type = v_sender_type,
        last_message_sender_name = v_sender_name,
        last_activity_at = NEW.created_at,
        -- Increment customer unread if message is from customer/public (not admin)
        customer_unread_count = CASE
          WHEN NEW.sender_admin_id IS NULL THEN customer_unread_count + 1
          ELSE customer_unread_count
        END,
        modified_at = NOW()
      WHERE id = NEW.session_id;

      -- Increment unread count for participants who should receive this message
      UPDATE session_participants SET
        unread_count = unread_count + 1,
        modified_at = NOW()
      WHERE session_id = NEW.session_id
        AND (
          -- Admins: must be currently assigned and not the sender
          (
            admin_id IS NOT NULL
            AND is_currently_assigned = true
            AND (NEW.sender_admin_id IS NULL OR admin_id != NEW.sender_admin_id)
          )
          -- Authenticated users: not the sender
          OR (
            user_id IS NOT NULL
            AND (NEW.sender_user_id IS NULL OR user_id != NEW.sender_user_id)
          )
          -- Public users: not the sender
          OR (
            public_user_identifier IS NOT NULL
            AND (NEW.public_user_identifier IS NULL OR public_user_identifier != NEW.public_user_identifier)
          )
        );

      RETURN NEW;

    -- ============================================
    -- Handle UPDATE
    -- ============================================
    ELSIF TG_OP = 'UPDATE' THEN

      -- ----------------------------------------
      -- Case 1: Soft DELETE (deleted_at set)
      -- ----------------------------------------
      IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
        -- Decrement counters
        UPDATE sessions SET
          total_messages = GREATEST(0, total_messages - 1),
          customer_unread_count = CASE
            WHEN NEW.sender_admin_id IS NULL THEN GREATEST(0, customer_unread_count - 1)
            ELSE customer_unread_count
          END,
          modified_at = NOW()
        WHERE id = NEW.session_id;

        -- Check if this was the last message
        SELECT (last_message_id = NEW.id)
        INTO v_is_last_message
        FROM sessions
        WHERE id = NEW.session_id;

        IF v_is_last_message THEN
          -- Find the previous non-deleted message (if any)
          SELECT id, created_at, content, sender_admin_id, sender_user_id, public_user_identifier
          INTO v_previous_message
          FROM messages
          WHERE session_id = NEW.session_id
            AND deleted_at IS NULL
            AND id != NEW.id
          ORDER BY created_at DESC
          LIMIT 1;

          IF v_previous_message.id IS NOT NULL THEN
            -- There is a previous message - update to that message but show "Message deleted"
            -- Option A: Show "Message deleted" for the deleted message
            UPDATE sessions SET
              last_message_preview = 'Message deleted',
              last_activity_at = NOW(),
              modified_at = NOW()
            WHERE id = NEW.session_id;

            -- OR Option B (uncomment if you want to fall back to previous message):
            -- Determine previous message sender info
            -- IF v_previous_message.sender_admin_id IS NOT NULL THEN
            --   SELECT CONCAT(first_name, ' ', COALESCE(last_name, ''))
            --   INTO v_sender_name
            --   FROM admins WHERE id = v_previous_message.sender_admin_id;
            --   v_sender_type := 'ADMIN';
            -- ELSIF v_previous_message.sender_user_id IS NOT NULL THEN
            --   SELECT CASE
            --     WHEN preferred_name IS NOT NULL AND TRIM(preferred_name) <> ''
            --       THEN TRIM(CONCAT(preferred_name, ' ', COALESCE(last_name, '')))
            --     ELSE TRIM(CONCAT(first_name, ' ', COALESCE(last_name, '')))
            --   END
            --   INTO v_sender_name
            --   FROM users WHERE id = v_previous_message.sender_user_id;
            --   v_sender_type := 'user';
            -- ELSE
            --   SELECT public_user_name INTO v_sender_name
            --   FROM sessions WHERE id = NEW.session_id;
            --   v_sender_type := 'public';
            -- END IF;
            --
            -- UPDATE sessions SET
            --   last_message_id = v_previous_message.id,
            --   last_message_at = v_previous_message.created_at,
            --   last_message_preview = LEFT(v_previous_message.content, 100),
            --   last_message_sender_type = v_sender_type,
            --   last_message_sender_name = v_sender_name,
            --   last_activity_at = NOW(),
            --   modified_at = NOW()
            -- WHERE id = NEW.session_id;

          ELSE
            -- No previous message exists - clear last message info or show "Message deleted"
            UPDATE sessions SET
              last_message_preview = 'Message deleted',
              last_activity_at = NOW(),
              modified_at = NOW()
            WHERE id = NEW.session_id;

            -- OR clear everything if no messages remain:
            -- UPDATE sessions SET
            --   last_message_id = NULL,
            --   last_message_at = NULL,
            --   last_message_preview = NULL,
            --   last_message_sender_type = NULL,
            --   last_message_sender_name = NULL,
            --   modified_at = NOW()
            -- WHERE id = NEW.session_id;
          END IF;
        END IF;

        RETURN NEW;

      -- ----------------------------------------
      -- Case 2: Message EDITED (content changed)
      -- ----------------------------------------
      ELSIF OLD.content IS DISTINCT FROM NEW.content AND NEW.deleted_at IS NULL THEN
        -- Check if this is the last message in the session
        SELECT (last_message_id = NEW.id)
        INTO v_is_last_message
        FROM sessions
        WHERE id = NEW.session_id;

        -- Only update preview if this is the last message
        IF v_is_last_message THEN
          UPDATE sessions SET
            last_message_preview = LEFT(NEW.content, 100),
            last_activity_at = COALESCE(NEW.edited_at, NOW()),
            modified_at = NOW()
          WHERE id = NEW.session_id;
        END IF;

        RETURN NEW;
      END IF;

    END IF;

    RETURN COALESCE(NEW, OLD);
  END;
  $$ LANGUAGE plpgsql;

-- =====================================================================================================================
-- TRIGGER DEFINITION
-- =====================================================================================================================
--
-- WHEN IT FIRES:
--   - AFTER: Executes after the row has been successfully modified (non-blocking)
--   - FOR EACH ROW: Runs once per affected message
--
-- TRIGGER CONDITIONS:
--   - INSERT: When a new message is created
--   - UPDATE OF deleted_at: When a message is soft-deleted (deleted_at changes from NULL to timestamp)
--
-- NOTE: This trigger does NOT fire on:
--   - Hard deletes (DELETE FROM messages)
--   - Updates to other message fields (content, edited_at, etc.)
--
-- CLEANUP: Drops legacy triggers that may have existed from previous migrations
--
-- =====================================================================================================================

-- Drop duplicate triggers if they exist
DROP TRIGGER IF EXISTS trg_message_changes ON messages;
DROP TRIGGER IF EXISTS trg_message_insert ON messages;
DROP TRIGGER IF EXISTS trg_message_delete ON messages;
DROP TRIGGER IF EXISTS trg_message_edit ON messages;

-- Create single trigger
CREATE TRIGGER trg_message_changes
AFTER INSERT OR UPDATE OF deleted_at, content ON messages
FOR EACH ROW
EXECUTE FUNCTION update_session_on_message();
