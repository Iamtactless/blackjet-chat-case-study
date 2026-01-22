-- =====================================================================================================================
-- DATABASE TRIGGER: Update Unread Count on Read Receipt Changes
-- =====================================================================================================================
--
-- PURPOSE:
--   Automatically maintains unread message counts for all participant types (admins, authenticated users, and
--   public users) when read receipts are created or deleted. This ensures real-time accuracy of unread badges
--   and notification counts without requiring manual synchronization.
--
-- WHY THIS EXISTS:
--   - Real-time unread counts: Badges and notification counters update instantly when messages are read
--   - Multi-participant support: Handles admins, authenticated users, and anonymous public users
--   - Customer unread tracking: Special handling for admin dashboard (customer_unread_count)
--   - Read state persistence: Tracks which message was last read by each participant
--   - Prevents double-counting: Ensures first admin to read a customer message decrements customer_unread_count
--
-- TRIGGERED BY:
--   Changes to the `message_read_receipts` table when:
--   - A new read receipt is created (INSERT) - someone reads a message
--   - A read receipt is deleted (DELETE) - rare, but supported for data correction
--
-- DATA MAINTAINED:
--
--   In `session_participants` table:
--     - unread_count          : Per-participant count of unread messages
--     - last_read_at          : Timestamp when this participant last read a message
--     - last_read_message_id  : ID of the last message read by this participant
--
--   In `sessions` table:
--     - customer_unread_count : Count of customer/public messages not yet read by any admin
--
-- BUSINESS LOGIC:
--
--   Read Receipt Creation (INSERT):
--     - Decrements unread_count for the reader (admin/user/public)
--     - Does NOT decrement if reader is also the message sender (self-reads don't count)
--     - For admins reading customer messages: Decrements customer_unread_count ONLY if this is the first admin to read it
--     - Updates last_read_at and last_read_message_id for the reader
--     - Skips processing if the message has been soft-deleted
--
--   Read Receipt Deletion (DELETE):
--     - Reverses the operations above (rare edge case, used for data correction)
--     - Increments unread_count back for the participant
--     - Increments customer_unread_count back if no other admin has read the message
--
--   Self-Read Prevention:
--     - If sender_admin_id matches reader admin_id → no unread decrement
--     - If sender_user_id matches reader user_id → no unread decrement
--     - If public_user_identifier matches reader identifier → no unread decrement
--
--   Customer Unread Count Logic:
--     - Only applies to messages sent by customers/public users (sender_admin_id IS NULL)
--     - Decrements when ANY admin reads a customer message for the first time
--     - Uses EXISTS check to prevent double-decrementing when multiple admins read the same message
--     - Increments back only if no admin has a read receipt for that message
--
--   Admin Assignment Requirement:
--     - Admin unread counts only update if is_currently_assigned = true
--     - Prevents unread counts for admins who have left the session
--
-- PARTICIPANT TYPES:
--
--   1. Admin (admin_id IS NOT NULL):
--      - Must be currently assigned to session
--      - Affects both personal unread_count and sessions.customer_unread_count
--      - Multiple admins can have separate unread counts for the same session
--
--   2. Authenticated User (user_id IS NOT NULL):
--      - Registered user with account
--      - Personal unread_count only
--      - Does not affect customer_unread_count
--
--   3. Public User (public_user_identifier IS NOT NULL):
--      - Anonymous user identified by a unique string (e.g., session token, device ID)
--      - Personal unread_count only
--      - Does not affect customer_unread_count
--
-- EXECUTION FLOW:
--
--   ON INSERT (Message Read):
--     1. Fetch message metadata (session_id, sender info, deleted_at)
--     2. Skip if message is soft-deleted
--     3. Determine reader type (admin/user/public)
--     4. If reader is NOT the sender:
--        a. Decrement reader's unread_count in session_participants
--        b. Update last_read_at and last_read_message_id
--     5. If reader is admin AND message is from customer AND no other admin has read it:
--        a. Decrement sessions.customer_unread_count
--
--   ON DELETE (Read Receipt Removed):
--     1. Fetch message metadata
--     2. Skip if message is soft-deleted
--     3. Determine reader type
--     4. If reader was NOT the sender:
--        a. Increment reader's unread_count back in session_participants
--     5. If reader was admin AND message is from customer AND no other admin has read it:
--        a. Increment sessions.customer_unread_count back
--
-- EXAMPLE SCENARIOS:
--
--   Scenario 1: Customer sends message, admin reads it
--     - Customer message created → customer_unread_count = 1, admin unread_count = 1
--     - Admin reads message → customer_unread_count = 0, admin unread_count = 0
--     - Admin's last_read_at and last_read_message_id updated
--
--   Scenario 2: Multiple admins, one reads customer message
--     - Customer message → Admin A unread = 1, Admin B unread = 1, customer_unread = 1
--     - Admin A reads → Admin A unread = 0, Admin B unread = 1, customer_unread = 0
--     - Admin B reads → Admin A unread = 0, Admin B unread = 0, customer_unread = 0 (unchanged)
--
--   Scenario 3: Admin sends message, customer reads it
--     - Admin message → customer unread = 1, customer_unread_count = 0 (no change, admin sent it)
--     - Customer reads → customer unread = 0
--
--   Scenario 4: User reads their own message
--     - User sends message → other participants' unread increments
--     - User reads their own message → no unread decrement (prevented by self-read check)
--
--   Scenario 5: Read receipt deleted (data correction)
--     - Admin had read a message → unread = 0
--     - Receipt deleted → unread = 1 (reverted)
--
-- PERFORMANCE NOTES:
--   - Executes on AFTER trigger (non-blocking for the insert/delete operation)
--   - Single JOIN to messages table to fetch metadata
--   - Conditional updates to session_participants and sessions
--   - EXISTS subquery for customer_unread_count double-read prevention
--   - Indexed lookups on message_id, session_id, admin_id, user_id
--
-- SOFT DELETE HANDLING:
--   - Checks message.deleted_at before processing
--   - Skips all unread updates if message is deleted
--   - Prevents stale read receipts from affecting counts
--
-- DEPENDENCIES:
--   Tables:
--     - message_read_receipts (source of changes)
--     - messages (for metadata lookup)
--     - session_participants (target of updates)
--     - sessions (target of customer_unread_count updates)
--
--   Columns in message_read_receipts:
--     - id, message_id, admin_id, user_id, public_user_identifier, read_at
--
--   Columns in messages:
--     - id, session_id, sender_admin_id, sender_user_id, public_user_identifier, deleted_at
--
--   Columns in session_participants:
--     - session_id, admin_id, user_id, public_user_identifier, unread_count,
--       last_read_at, last_read_message_id, is_currently_assigned, modified_at
--
--   Columns in sessions:
--     - id, customer_unread_count, modified_at
--
-- MAINTENANCE:
--   - If message_read_receipts schema changes, review reader type detection logic
--   - If participant types expand, add new ELSIF branches for each type
--   - Monitor EXISTS subquery performance if message_read_receipts grows very large
--   - Consider composite indexes on (message_id, admin_id) for EXISTS checks
--
-- KNOWN LIMITATIONS:
--   - Assumes reader identifiers (admin_id, user_id, public_user_identifier) are mutually exclusive
--   - DELETE handling is rare and primarily for data correction scenarios
--   - Does not handle UPDATE operations (read receipts are typically immutable)
--   - Relies on soft-delete pattern for messages (deleted_at column)
--
-- EDGE CASES HANDLED:
--   - Self-reads: Sender reading their own message doesn't decrement unread
--   - Deleted messages: Read receipts on deleted messages are ignored
--   - Multiple admins: Only first admin to read decrements customer_unread_count
--   - Negative prevention: Uses GREATEST(0, count - 1) to prevent negative unread counts
--   - Unassigned admins: Only currently assigned admins have unread counts updated
--
-- =====================================================================================================================

CREATE OR REPLACE FUNCTION update_unread_on_read_receipt()
RETURNS TRIGGER AS $$
DECLARE
  v_session_id UUID;
  v_message_sender_admin_id UUID;
  v_message_sender_user_id UUID;
  v_message_public_user_identifier VARCHAR(255);
  v_message_deleted_at TIMESTAMPTZ;
BEGIN
  -- Get message info
  SELECT
    session_id,
    sender_admin_id,
    sender_user_id,
    public_user_identifier,
    deleted_at
  INTO
    v_session_id,
    v_message_sender_admin_id,
    v_message_sender_user_id,
    v_message_public_user_identifier,
    v_message_deleted_at
  FROM messages
  WHERE id = COALESCE(NEW.message_id, OLD.message_id);

  -- Skip if message is deleted
  IF v_message_deleted_at IS NOT NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- ============================================
  -- Handle INSERT (message read)
  -- ============================================
  IF TG_OP = 'INSERT' THEN

    -- ----------------------------------------
    -- Admin reading a message
    -- ----------------------------------------
    IF NEW.admin_id IS NOT NULL THEN
      -- Decrement admin's unread count (only for messages not sent by this admin)
      IF v_message_sender_admin_id IS NULL OR v_message_sender_admin_id != NEW.admin_id THEN
        UPDATE session_participants SET
          unread_count = GREATEST(0, unread_count - 1),
          last_read_at = NEW.read_at,
          last_read_message_id = NEW.message_id,
          modified_at = NOW()
        WHERE session_id = v_session_id
          AND admin_id = NEW.admin_id
          AND is_currently_assigned = true;
      END IF;

      -- Update sessions.customer_unread_count if admin read a customer message
      -- (message not sent by any admin)
      IF v_message_sender_admin_id IS NULL THEN
        UPDATE sessions SET
          customer_unread_count = GREATEST(0, customer_unread_count - 1),
          modified_at = NOW()
        WHERE id = v_session_id
          -- Only decrement if this is the first admin to read this message
          AND NOT EXISTS (
            SELECT 1 FROM message_read_receipts mrr
            WHERE mrr.message_id = NEW.message_id
              AND mrr.admin_id IS NOT NULL
              AND mrr.id != NEW.id
          );
      END IF;

    -- ----------------------------------------
    -- Authenticated user reading a message
    -- ----------------------------------------
    ELSIF NEW.user_id IS NOT NULL THEN
      -- Decrement user's unread count (only for messages not sent by this user)
      IF v_message_sender_user_id IS NULL OR v_message_sender_user_id != NEW.user_id THEN
        UPDATE session_participants SET
          unread_count = GREATEST(0, unread_count - 1),
          last_read_at = NEW.read_at,
          last_read_message_id = NEW.message_id,
          modified_at = NOW()
        WHERE session_id = v_session_id
          AND user_id = NEW.user_id;
      END IF;

    -- ----------------------------------------
    -- Public user reading a message
    -- ----------------------------------------
    ELSIF NEW.public_user_identifier IS NOT NULL THEN
      -- Decrement public user's unread count (only for messages not sent by this public user)
      IF v_message_public_user_identifier IS NULL OR v_message_public_user_identifier != NEW.public_user_identifier THEN
        UPDATE session_participants SET
          unread_count = GREATEST(0, unread_count - 1),
          last_read_at = NEW.read_at,
          last_read_message_id = NEW.message_id,
          modified_at = NOW()
        WHERE session_id = v_session_id
          AND public_user_identifier = NEW.public_user_identifier;
      END IF;
    END IF;

    RETURN NEW;

  -- ============================================
  -- Handle DELETE (read receipt removed - rare)
  -- ============================================
  ELSIF TG_OP = 'DELETE' THEN

    -- Admin's read receipt deleted
    IF OLD.admin_id IS NOT NULL THEN
      -- Increment admin's unread count back
      IF v_message_sender_admin_id IS NULL OR v_message_sender_admin_id != OLD.admin_id THEN
        UPDATE session_participants SET
          unread_count = unread_count + 1,
          modified_at = NOW()
        WHERE session_id = v_session_id
          AND admin_id = OLD.admin_id
          AND is_currently_assigned = true;
      END IF;

      -- Increment customer_unread_count if no other admin has read it
      IF v_message_sender_admin_id IS NULL THEN
        UPDATE sessions SET
          customer_unread_count = customer_unread_count + 1,
          modified_at = NOW()
        WHERE id = v_session_id
          AND NOT EXISTS (
            SELECT 1 FROM message_read_receipts mrr
            WHERE mrr.message_id = OLD.message_id
              AND mrr.admin_id IS NOT NULL
          );
      END IF;

    -- User's read receipt deleted
    ELSIF OLD.user_id IS NOT NULL THEN
      IF v_message_sender_user_id IS NULL OR v_message_sender_user_id != OLD.user_id THEN
        UPDATE session_participants SET
          unread_count = unread_count + 1,
          modified_at = NOW()
        WHERE session_id = v_session_id
          AND user_id = OLD.user_id;
      END IF;

    -- Public user's read receipt deleted
    ELSIF OLD.public_user_identifier IS NOT NULL THEN
      IF v_message_public_user_identifier IS NULL OR v_message_public_user_identifier != OLD.public_user_identifier THEN
        UPDATE session_participants SET
          unread_count = unread_count + 1,
          modified_at = NOW()
        WHERE session_id = v_session_id
          AND public_user_identifier = OLD.public_user_identifier;
      END IF;
    END IF;

    RETURN OLD;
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
--   - FOR EACH ROW: Runs once per affected read receipt
--
-- TRIGGER CONDITIONS:
--   - INSERT: When a new read receipt is created (someone reads a message)
--   - DELETE: When a read receipt is removed (rare, typically for data correction)
--
-- NOTE: This trigger does NOT fire on:
--   - UPDATE operations (read receipts are typically immutable)
--
-- CLEANUP: Drops legacy triggers that may have existed from previous migrations
--
-- =====================================================================================================================

-- Drop the old trigger
DROP TRIGGER IF EXISTS trg_read_receipt_customer_unread ON message_read_receipts;
DROP TRIGGER IF EXISTS trg_read_receipt_unread_update ON message_read_receipts;
-- Drop legacy function if exists
DROP FUNCTION IF EXISTS update_customer_unread_on_read();

-- Create the new trigger
CREATE TRIGGER trg_read_receipt_unread_update
AFTER INSERT OR DELETE ON message_read_receipts
FOR EACH ROW
EXECUTE FUNCTION update_unread_on_read_receipt();
