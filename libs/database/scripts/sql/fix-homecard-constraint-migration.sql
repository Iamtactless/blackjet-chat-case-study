-- Fix for: constraint "homecards_category_slug_homecard_categories_slug_fk" of relation "homecards" does not exist
-- This script safely handles the removal of homecard-related constraints and tables that may or may not exist
-- It should be run before attempting to run migration 0047_busy_kronos.sql

BEGIN;

-- ======================================
-- 1. Safely drop foreign key constraints
-- ======================================
DO $$
BEGIN
    -- Drop category_slug constraint if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'homecards_category_slug_homecard_categories_slug_fk'
        AND table_name = 'homecards'
        AND constraint_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP CONSTRAINT homecards_category_slug_homecard_categories_slug_fk;
        RAISE NOTICE 'Dropped constraint: homecards_category_slug_homecard_categories_slug_fk';
    ELSE
        RAISE NOTICE 'Constraint homecards_category_slug_homecard_categories_slug_fk does not exist, skipping';
    END IF;
    
    -- Drop type_slug constraint if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'homecards_type_slug_homecard_types_slug_fk'
        AND table_name = 'homecards'
        AND constraint_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP CONSTRAINT homecards_type_slug_homecard_types_slug_fk;
        RAISE NOTICE 'Dropped constraint: homecards_type_slug_homecard_types_slug_fk';
    ELSE
        RAISE NOTICE 'Constraint homecards_type_slug_homecard_types_slug_fk does not exist, skipping';
    END IF;
    
    -- Drop created_by constraint if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'homecards_created_by_admins_id_fk'
        AND table_name = 'homecards'
        AND constraint_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP CONSTRAINT homecards_created_by_admins_id_fk;
        RAISE NOTICE 'Dropped constraint: homecards_created_by_admins_id_fk';
    ELSE
        RAISE NOTICE 'Constraint homecards_created_by_admins_id_fk does not exist, skipping';
    END IF;
END $$;

-- ======================================
-- 2. Drop indexes if they exist
-- ======================================
DROP INDEX IF EXISTS public.homecards_category_slug_idx;
DROP INDEX IF EXISTS public.homecards_type_slug_idx;
DROP INDEX IF EXISTS public.homecards_order_shown_idx;

-- ======================================
-- 3. Drop columns from homecards table if they exist
-- ======================================
DO $$
BEGIN
    -- Drop title column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'title'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN title;
        RAISE NOTICE 'Dropped column: title';
    END IF;
    
    -- Drop description column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'description'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN description;
        RAISE NOTICE 'Dropped column: description';
    END IF;
    
    -- Drop category_slug column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'category_slug'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN category_slug;
        RAISE NOTICE 'Dropped column: category_slug';
    END IF;
    
    -- Drop type_slug column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'type_slug'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN type_slug;
        RAISE NOTICE 'Dropped column: type_slug';
    END IF;
    
    -- Drop action_text column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'action_text'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN action_text;
        RAISE NOTICE 'Dropped column: action_text';
    END IF;
    
    -- Drop icon_url column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'icon_url'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN icon_url;
        RAISE NOTICE 'Dropped column: icon_url';
    END IF;
    
    -- Drop order_shown column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'order_shown'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN order_shown;
        RAISE NOTICE 'Dropped column: order_shown';
    END IF;
    
    -- Drop created_by column if it exists
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'created_by'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards DROP COLUMN created_by;
        RAISE NOTICE 'Dropped column: created_by';
    END IF;
END $$;

-- ======================================
-- 4. Drop related tables if they exist
-- ======================================
DROP TABLE IF EXISTS public.homecard_categories CASCADE;
DROP TABLE IF EXISTS public.homecard_types CASCADE;

-- ======================================
-- 5. Drop enum type if it exists
-- ======================================
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_shown') THEN
        DROP TYPE public.order_shown;
        RAISE NOTICE 'Dropped type: order_shown';
    END IF;
END $$;

-- ======================================
-- 6. Add new columns if they don't exist
-- ======================================
DO $$
BEGIN
    -- Add cms_label column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'cms_label'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards ADD COLUMN cms_label varchar;
        -- Temporarily set a default value for existing rows
        UPDATE public.homecards SET cms_label = label WHERE cms_label IS NULL;
        -- Now make it NOT NULL
        ALTER TABLE public.homecards ALTER COLUMN cms_label SET NOT NULL;
        RAISE NOTICE 'Added column: cms_label';
    END IF;
    
    -- Add push_notification_enabled column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'push_notification_enabled'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards ADD COLUMN push_notification_enabled boolean DEFAULT false;
        RAISE NOTICE 'Added column: push_notification_enabled';
    END IF;
    
    -- Add push_notification_title column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'push_notification_title'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards ADD COLUMN push_notification_title varchar;
        RAISE NOTICE 'Added column: push_notification_title';
    END IF;
    
    -- Add push_notification_body column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'homecards' 
        AND column_name = 'push_notification_body'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards ADD COLUMN push_notification_body varchar;
        RAISE NOTICE 'Added column: push_notification_body';
    END IF;
END $$;

-- ======================================
-- 7. Handle duplicates and add unique constraint if it doesn't exist
-- ======================================
DO $$
DECLARE
    duplicate_count INTEGER;
BEGIN
    -- First, check for duplicates
    SELECT COUNT(*) INTO duplicate_count
    FROM (
        SELECT cms_label, COUNT(*) as cnt
        FROM public.homecards
        WHERE cms_label IS NOT NULL
        GROUP BY cms_label
        HAVING COUNT(*) > 1
    ) dups;
    
    IF duplicate_count > 0 THEN
        RAISE NOTICE 'Found % duplicate cms_label values, fixing...', duplicate_count;
        
        -- Update duplicates by appending a unique suffix
        UPDATE public.homecards h1
        SET cms_label = h1.cms_label || '-' || h1.id
        WHERE EXISTS (
            SELECT 1
            FROM public.homecards h2
            WHERE h2.cms_label = h1.cms_label
            AND h2.id < h1.id
        );
        
        RAISE NOTICE 'Fixed duplicate cms_label values';
    END IF;
    
    -- Now add the unique constraint if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'homecards_cms_label_unique'
        AND table_name = 'homecards'
        AND constraint_schema = 'public'
    ) THEN
        ALTER TABLE public.homecards ADD CONSTRAINT homecards_cms_label_unique UNIQUE(cms_label);
        RAISE NOTICE 'Added constraint: homecards_cms_label_unique';
    ELSE
        RAISE NOTICE 'Constraint homecards_cms_label_unique already exists';
    END IF;
END $$;

-- ======================================
-- 8. Create index if it doesn't exist
-- ======================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE indexname = 'homecards_cms_label_idx'
        AND schemaname = 'public'
    ) THEN
        CREATE INDEX homecards_cms_label_idx ON public.homecards (cms_label);
        RAISE NOTICE 'Created index: homecards_cms_label_idx';
    END IF;
END $$;

-- ======================================
-- 9. Verification
-- ======================================
DO $$
DECLARE
    col_count INTEGER;
    constraint_count INTEGER;
BEGIN
    -- Check that old columns are removed
    SELECT COUNT(*) INTO col_count
    FROM information_schema.columns 
    WHERE table_name = 'homecards' 
    AND column_name IN ('title', 'description', 'category_slug', 'type_slug', 'action_text', 'icon_url', 'order_shown', 'created_by')
    AND table_schema = 'public';
    
    IF col_count > 0 THEN
        RAISE WARNING 'Some old columns still exist in homecards table';
    ELSE
        RAISE NOTICE 'All old columns successfully removed from homecards table';
    END IF;
    
    -- Check that new columns exist
    SELECT COUNT(*) INTO col_count
    FROM information_schema.columns 
    WHERE table_name = 'homecards' 
    AND column_name IN ('cms_label', 'push_notification_enabled', 'push_notification_title', 'push_notification_body')
    AND table_schema = 'public';
    
    IF col_count = 4 THEN
        RAISE NOTICE 'All new columns successfully added to homecards table';
    ELSE
        RAISE WARNING 'Not all new columns exist in homecards table';
    END IF;
    
    -- Check that old constraints are removed
    SELECT COUNT(*) INTO constraint_count
    FROM information_schema.table_constraints 
    WHERE constraint_name IN (
        'homecards_category_slug_homecard_categories_slug_fk',
        'homecards_type_slug_homecard_types_slug_fk',
        'homecards_created_by_admins_id_fk'
    )
    AND table_schema = 'public';
    
    IF constraint_count = 0 THEN
        RAISE NOTICE 'All old constraints successfully removed';
    ELSE
        RAISE WARNING 'Some old constraints still exist';
    END IF;
END $$;

COMMIT;

-- Summary message
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '======================================';
    RAISE NOTICE 'Migration fix completed successfully!';
    RAISE NOTICE 'You can now run: pnpm db:migrate:main';
    RAISE NOTICE '======================================';
END $$;