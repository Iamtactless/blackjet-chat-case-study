-- Fix for: cannot drop type chat_status because other objects depend on it
-- This script will remove the 'status' column from 'admins' (if it exists) and then drop the type.

-- 1. Drop the 'status' column from 'admins' if it exists and uses chat_status
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'admins'
      AND column_name = 'status'
      AND udt_name = 'chat_status'
  ) THEN
    EXECUTE 'ALTER TABLE admins DROP COLUMN status';
  END IF;
END $$;

-- 2. Drop the type if it exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'chat_status') THEN
    DROP TYPE chat_status;
  END IF;
END $$; 