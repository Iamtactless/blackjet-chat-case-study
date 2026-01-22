-- ============================================================================
-- FIX HOMECARDS CATEGORY CONSTRAINT
-- ============================================================================
-- Purpose: Safely remove orphaned foreign key constraint from homecards table
--
-- Context:
-- Migration 0046 created the homecard_categories table and a foreign key
-- constraint: homecards_category_slug_homecard_categories_slug_fk
--
-- Migration 0058 dropped both the homecard_categories table (using CASCADE)
-- and the category_slug column from homecards table.
--
-- Issue:
-- In some database states, the constraint may still be referenced in metadata
-- even though the table/column no longer exist, causing migration errors.
--
-- This script safely handles all possible states of the constraint.
-- ============================================================================

-- Start transaction for safety
BEGIN;

-- ============================================================================
-- STEP 1: Check current state of homecards table
-- ============================================================================

DO $$
DECLARE
    v_table_exists BOOLEAN;
    v_column_exists BOOLEAN;
    v_constraint_exists BOOLEAN;
    v_referenced_table_exists BOOLEAN;
BEGIN
    -- Check if homecards table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'homecards'
    ) INTO v_table_exists;

    RAISE NOTICE 'Homecards table exists: %', v_table_exists;

    IF v_table_exists THEN
        -- Check if category_slug column exists
        SELECT EXISTS (
            SELECT FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'homecards'
            AND column_name = 'category_slug'
        ) INTO v_column_exists;

        RAISE NOTICE 'Category_slug column exists: %', v_column_exists;

        -- Check if homecard_categories table exists
        SELECT EXISTS (
            SELECT FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name = 'homecard_categories'
        ) INTO v_referenced_table_exists;

        RAISE NOTICE 'Homecard_categories table exists: %', v_referenced_table_exists;

        -- Check if constraint exists in pg_constraint
        SELECT EXISTS (
            SELECT FROM pg_constraint
            WHERE conname = 'homecards_category_slug_homecard_categories_slug_fk'
            AND conrelid = 'public.homecards'::regclass
        ) INTO v_constraint_exists;

        RAISE NOTICE 'Constraint exists in pg_constraint: %', v_constraint_exists;
    END IF;
END $$;

-- ============================================================================
-- STEP 2: Drop the constraint if it exists
-- ============================================================================

DO $$
DECLARE
    v_constraint_exists BOOLEAN;
    v_table_exists BOOLEAN;
BEGIN
    -- Check if homecards table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'homecards'
    ) INTO v_table_exists;

    IF v_table_exists THEN
        -- Check if the constraint exists
        SELECT EXISTS (
            SELECT FROM pg_constraint
            WHERE conname = 'homecards_category_slug_homecard_categories_slug_fk'
            AND conrelid = 'public.homecards'::regclass
        ) INTO v_constraint_exists;

        IF v_constraint_exists THEN
            RAISE NOTICE 'Dropping constraint: homecards_category_slug_homecard_categories_slug_fk';

            EXECUTE 'ALTER TABLE public.homecards DROP CONSTRAINT IF EXISTS homecards_category_slug_homecard_categories_slug_fk';

            RAISE NOTICE 'Constraint dropped successfully';
        ELSE
            RAISE NOTICE 'Constraint does not exist - no action needed';
        END IF;
    ELSE
        RAISE NOTICE 'Homecards table does not exist - no action needed';
    END IF;
END $$;

-- ============================================================================
-- STEP 3: Drop the index if it exists
-- ============================================================================

DO $$
DECLARE
    v_index_exists BOOLEAN;
BEGIN
    -- Check if the index exists
    SELECT EXISTS (
        SELECT FROM pg_indexes
        WHERE schemaname = 'public'
        AND tablename = 'homecards'
        AND indexname = 'homecards_category_slug_idx'
    ) INTO v_index_exists;

    IF v_index_exists THEN
        RAISE NOTICE 'Dropping index: homecards_category_slug_idx';

        DROP INDEX IF EXISTS public.homecards_category_slug_idx;

        RAISE NOTICE 'Index dropped successfully';
    ELSE
        RAISE NOTICE 'Index does not exist - no action needed';
    END IF;
END $$;

-- ============================================================================
-- STEP 4: Drop the category_slug column if it still exists
-- ============================================================================

DO $$
DECLARE
    v_column_exists BOOLEAN;
    v_table_exists BOOLEAN;
BEGIN
    -- Check if homecards table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'homecards'
    ) INTO v_table_exists;

    IF v_table_exists THEN
        -- Check if category_slug column exists
        SELECT EXISTS (
            SELECT FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'homecards'
            AND column_name = 'category_slug'
        ) INTO v_column_exists;

        IF v_column_exists THEN
            RAISE NOTICE 'Dropping column: category_slug';

            ALTER TABLE public.homecards DROP COLUMN IF EXISTS category_slug;

            RAISE NOTICE 'Column dropped successfully';
        ELSE
            RAISE NOTICE 'Category_slug column does not exist - no action needed';
        END IF;
    END IF;
END $$;

-- ============================================================================
-- STEP 5: Verify final state
-- ============================================================================

DO $$
DECLARE
    v_constraint_exists BOOLEAN;
    v_column_exists BOOLEAN;
    v_index_exists BOOLEAN;
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FINAL STATE VERIFICATION';
    RAISE NOTICE '========================================';

    -- Check constraint
    SELECT EXISTS (
        SELECT FROM pg_constraint
        WHERE conname = 'homecards_category_slug_homecard_categories_slug_fk'
        AND conrelid = 'public.homecards'::regclass
    ) INTO v_constraint_exists;

    -- Check column
    SELECT EXISTS (
        SELECT FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'homecards'
        AND column_name = 'category_slug'
    ) INTO v_column_exists;

    -- Check index
    SELECT EXISTS (
        SELECT FROM pg_indexes
        WHERE schemaname = 'public'
        AND tablename = 'homecards'
        AND indexname = 'homecards_category_slug_idx'
    ) INTO v_index_exists;

    RAISE NOTICE 'Constraint exists: % (should be FALSE)', v_constraint_exists;
    RAISE NOTICE 'Column exists: % (should be FALSE)', v_column_exists;
    RAISE NOTICE 'Index exists: % (should be FALSE)', v_index_exists;

    IF v_constraint_exists OR v_column_exists OR v_index_exists THEN
        RAISE EXCEPTION 'Cleanup incomplete - some objects still exist';
    ELSE
        RAISE NOTICE 'SUCCESS: All objects cleaned up successfully';
        RAISE NOTICE '========================================';
        RAISE NOTICE 'Script completed successfully';
        RAISE NOTICE '========================================';
    END IF;
END $$;

-- Commit transaction
COMMIT;
