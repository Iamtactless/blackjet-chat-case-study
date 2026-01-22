-- =====================================================================================================================
-- DATABASE TRIGGER: Update Session Admin Assignment
-- =====================================================================================================================
--
-- PURPOSE:
--   Automatically maintains denormalized admin assignment data in the `sessions` table whenever admin participants
--   are added, updated, or removed from a chat session. This ensures the session record always reflects the current
--   and historical state of admin assignments without requiring manual synchronization.
--
-- WHY THIS EXISTS:
--   - Performance: Avoid expensive JOINs and aggregations when querying session lists
--   - Real-time accuracy: Admin assignment data is instantly updated when participants change
--   - Historical tracking: Preserves information about the first admin ever assigned to a session
--   - Multi-admin support: Tracks multiple admins assigned to a single session
--
-- TRIGGERED BY:
--   Changes to the `session_participants` table when:
--   - A new admin is assigned (INSERT with admin_id)
--   - An admin's assignment status changes (UPDATE of is_currently_assigned)
--   - An admin joins or leaves (UPDATE of joined_at or left_at)
--   - A participant record is deleted (DELETE)
--
-- DATA MAINTAINED IN `sessions` TABLE:
--   1. assigned_admin_count       : Total number of currently assigned admins
--   2. assigned_admin_ids         : JSONB array of all currently assigned admin IDs (most recent first)
--   3. primary_admin_id           : The most recently assigned admin (considered the "primary" admin)
--   4. primary_admin_assigned_at  : Timestamp when the primary admin was assigned
--   5. first_admin_id             : The very first admin ever assigned to this session (never changes once set)
--   6. first_admin_assigned_at    : Timestamp when the first admin was assigned (never changes once set)
--
-- BUSINESS LOGIC:
--   - "Currently assigned" means: admin_id IS NOT NULL AND is_currently_assigned = true
--   - Primary admin = most recently joined admin (ORDER BY joined_at DESC)
--   - First admin = earliest admin ever assigned (ORDER BY joined_at ASC, set once and preserved)
--   - Supports multiple admins: A session can have multiple admins assigned simultaneously
--
-- EXECUTION FLOW:
--   1. Extract session_id from the changed row
--   2. Skip execution if the participant is not an admin (optimization)
--   3. Query all currently assigned admins for this session
--   4. Calculate aggregated values (count, IDs array, primary admin)
--   5. Preserve or set the first_admin_id (historical data, never overwritten)
--   6. Update the sessions table with all computed values
--
-- EXAMPLE SCENARIOS:
--
--   Scenario 1: First admin assigned to a new session
--     - Session starts with 0 admins
--     - Admin A joins → assigned_admin_count = 1, primary_admin_id = A, first_admin_id = A
--
--   Scenario 2: Second admin joins
--     - Admin A already assigned
--     - Admin B joins → assigned_admin_count = 2, primary_admin_id = B (most recent), first_admin_id = A (unchanged)
--
--   Scenario 3: Primary admin leaves
--     - Admins A and B assigned (B is primary)
--     - Admin B leaves → assigned_admin_count = 1, primary_admin_id = A, first_admin_id = A (unchanged)
--
--   Scenario 4: Admin reassignment (transfer)
--     - Admin A leaves, Admin C joins
--     - assigned_admin_count = 1, primary_admin_id = C, first_admin_id = A (unchanged, historical)
--
-- PERFORMANCE NOTES:
--   - Executes on AFTER trigger (does not block the original INSERT/UPDATE/DELETE)
--   - Single query to aggregate current admin state
--   - Single UPDATE to sessions table
--   - Indexed lookups on session_id and admin_id
--
-- DEPENDENCIES:
--   Tables:
--     - session_participants (source of changes)
--     - sessions (target of updates)
--
--   Columns in session_participants:
--     - session_id, admin_id, is_currently_assigned, joined_at, left_at
--
--   Columns in sessions:
--     - id, assigned_admin_count, assigned_admin_ids, primary_admin_id, primary_admin_assigned_at,
--       first_admin_id, first_admin_assigned_at, modified_at
--
-- MAINTENANCE:
--   - If session_participants schema changes, review filter conditions (WHERE clause)
--   - If business rules change (e.g., "primary admin" definition), update aggregation logic
--   - Monitor trigger performance if session_participants table grows very large
--
-- =====================================================================================================================

CREATE OR REPLACE FUNCTION update_session_admin_assignment()
RETURNS TRIGGER AS $$
DECLARE
  v_session_id UUID;
  v_admin_count INTEGER;
  v_admin_ids JSONB;
  v_primary_admin_id UUID;
  v_primary_assigned_at TIMESTAMPTZ;
  v_first_admin_id UUID;
  v_first_assigned_at TIMESTAMPTZ;
BEGIN
  -- Determine session ID from the trigger context
  v_session_id := COALESCE(NEW.session_id, OLD.session_id);

  -- Skip if not an admin participant
  IF COALESCE(NEW.admin_id, OLD.admin_id) IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Get current admin assignment state
  SELECT
    COUNT(*),
    COALESCE(jsonb_agg(admin_id ORDER BY joined_at DESC), '[]'::jsonb),
    -- Primary admin is the most recently assigned
    (array_agg(admin_id ORDER BY joined_at DESC))[1],
    MAX(joined_at)
  INTO
    v_admin_count,
    v_admin_ids,
    v_primary_admin_id,
    v_primary_assigned_at
  FROM session_participants
  WHERE session_id = v_session_id
    AND admin_id IS NOT NULL
    AND is_currently_assigned = true;

  -- Get first admin ever assigned (historical)
  SELECT first_admin_id, first_admin_assigned_at
  INTO v_first_admin_id, v_first_assigned_at
  FROM sessions
  WHERE id = v_session_id;

  -- Set first admin if not already set
  IF v_first_admin_id IS NULL AND v_admin_count > 0 THEN
    SELECT admin_id, joined_at
    INTO v_first_admin_id, v_first_assigned_at
    FROM session_participants
    WHERE session_id = v_session_id
      AND admin_id IS NOT NULL
    ORDER BY joined_at ASC
    LIMIT 1;
  END IF;

  -- Update session with new values
  UPDATE sessions SET
    assigned_admin_count = COALESCE(v_admin_count, 0),
    assigned_admin_ids = COALESCE(v_admin_ids, '[]'::jsonb),
    primary_admin_id = v_primary_admin_id,
    primary_admin_assigned_at = v_primary_assigned_at,
    first_admin_id = v_first_admin_id,
    first_admin_assigned_at = v_first_assigned_at,
    modified_at = NOW()
  WHERE id = v_session_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- =====================================================================================================================
-- TRIGGER DEFINITION
-- =====================================================================================================================
--
-- WHEN IT FIRES:
--   - AFTER: Executes after the row has been successfully modified (non-blocking)
--   - FOR EACH ROW: Runs once per affected row (not once per statement)
--
-- TRIGGER CONDITIONS:
--   - INSERT: When a new participant is added
--   - UPDATE OF is_currently_assigned, admin_id, left_at, joined_at: When these specific columns change
--   - DELETE: When a participant record is removed
--
-- NOTE: This trigger only monitors changes to columns that affect admin assignment status
--
-- =====================================================================================================================

DROP TRIGGER IF EXISTS trg_session_participants_admin_assignment ON session_participants;
CREATE TRIGGER trg_session_participants_admin_assignment
AFTER INSERT OR UPDATE OF is_currently_assigned, admin_id, left_at, joined_at
OR DELETE ON session_participants
FOR EACH ROW
EXECUTE FUNCTION update_session_admin_assignment();
