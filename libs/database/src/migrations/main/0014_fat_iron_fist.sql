CREATE TABLE "hellozai_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"financial_transaction_id" uuid NOT NULL,
	"hellozai_transaction_id" varchar,
	"hellozai_data" json,
	"hellozai_status_code" varchar(50),
	"hellozai_payment_status" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hellozai_logs" ADD CONSTRAINT "hellozai_logs_financial_transaction_id_financial_transactions_id_fk" FOREIGN KEY ("financial_transaction_id") REFERENCES "public"."financial_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hellozai_logs_financial_transaction_id_idx" ON "hellozai_logs" USING btree ("financial_transaction_id");