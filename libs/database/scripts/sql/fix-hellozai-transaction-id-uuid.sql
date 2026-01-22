-- Fix hellozai_transaction_id column type in hellozai_logs table

ALTER TABLE "hellozai_logs"
  ALTER COLUMN "hellozai_transaction_id" TYPE uuid
  USING "hellozai_transaction_id"::uuid; 