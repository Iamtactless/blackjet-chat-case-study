CREATE TABLE "hellozai_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"financial_transaction_id" uuid,
	"hellozai_transaction_id" uuid NOT NULL,
	"hellozai_data" json,
	"hellozai_status_code" varchar,
	"hellozai_payment_status" varchar,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "hellozai_logs" ADD CONSTRAINT "hellozai_logs_financial_transaction_id_financial_transactions_id_fk" FOREIGN KEY ("financial_transaction_id") REFERENCES "public"."financial_transactions"("id") ON DELETE cascade ON UPDATE no action;