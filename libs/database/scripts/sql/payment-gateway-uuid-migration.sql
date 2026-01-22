-- Start a transaction to ensure all operations succeed or fail together
BEGIN;

-- 1. Add UUID columns
ALTER TABLE "payment_gateways" ADD COLUMN "id_uuid" uuid DEFAULT gen_random_uuid();
ALTER TABLE "payment_gateway_percentages" ADD COLUMN "payment_gateway_id_uuid" uuid;

-- 2. Create a mapping between old integer IDs and new UUIDs
UPDATE "payment_gateways" SET "id_uuid" = gen_random_uuid();

-- 3. Create a temporary mapping table for easier reference
CREATE TEMPORARY TABLE id_mapping AS
SELECT id AS old_id, id_uuid AS new_id FROM "payment_gateways";

-- 4. Update the payment_gateway_percentages table with the new UUIDs
UPDATE "payment_gateway_percentages" pp
SET payment_gateway_id_uuid = m.new_id
FROM id_mapping m
WHERE pp.payment_gateway_id = m.old_id;

-- 5. Verify the data migration
DO $$
DECLARE
    pg_count INTEGER;
    pp_count INTEGER;
    pp_mapped_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO pg_count FROM "payment_gateways";
    SELECT COUNT(*) INTO pp_count FROM "payment_gateway_percentages";
    SELECT COUNT(*) INTO pp_mapped_count FROM "payment_gateway_percentages" WHERE payment_gateway_id_uuid IS NOT NULL;
    
    IF (SELECT COUNT(*) FROM "payment_gateways" WHERE id_uuid IS NULL) > 0 THEN
        RAISE EXCEPTION 'Not all records in payment_gateways have UUIDs assigned';
    END IF;
    
    IF pp_mapped_count != pp_count THEN
        RAISE EXCEPTION 'Not all records in payment_gateway_percentages were mapped: % out of %', pp_mapped_count, pp_count;
    END IF;
END $$;

-- 6. Drop the foreign key constraint
ALTER TABLE "payment_gateway_percentages" 
DROP CONSTRAINT IF EXISTS "payment_gateway_percentages_payment_gateway_id_payment_gateways";

-- 7. Drop indexes on the old column
DROP INDEX IF EXISTS "payment_gateway_percentages_payment_gateway_id_idx";

-- 8. Make the UUID columns NOT NULL
ALTER TABLE "payment_gateways" ALTER COLUMN "id_uuid" SET NOT NULL;
ALTER TABLE "payment_gateway_percentages" ALTER COLUMN "payment_gateway_id_uuid" SET NOT NULL;

-- 9. Drop the old primary key constraint
ALTER TABLE "payment_gateways" DROP CONSTRAINT "payment_gateways_pkey";

-- 10. Rename the columns
ALTER TABLE "payment_gateways" DROP COLUMN "id";
ALTER TABLE "payment_gateways" RENAME COLUMN "id_uuid" TO "id";
ALTER TABLE "payment_gateway_percentages" DROP COLUMN "payment_gateway_id";
ALTER TABLE "payment_gateway_percentages" RENAME COLUMN "payment_gateway_id_uuid" TO "payment_gateway_id";

-- 11. Add primary key constraint to the new UUID column
ALTER TABLE "payment_gateways" ADD PRIMARY KEY ("id");

-- 12. Add foreign key constraint with the new UUIDs
ALTER TABLE "payment_gateway_percentages"
ADD CONSTRAINT "payment_gateway_percentages_payment_gateway_id_payment_gateways"
FOREIGN KEY ("payment_gateway_id") REFERENCES "payment_gateways"("id");

-- 13. Recreate indexes
CREATE INDEX "payment_gateway_percentages_payment_gateway_id_idx" 
ON "payment_gateway_percentages"("payment_gateway_id");

-- Commit the transaction
COMMIT;