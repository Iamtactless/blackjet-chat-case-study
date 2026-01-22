CREATE TABLE "gst_rates" (
	"effective_date" timestamp with time zone PRIMARY KEY NOT NULL,
	"gst_rate" numeric(4, 4) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone DEFAULT NULL
);
