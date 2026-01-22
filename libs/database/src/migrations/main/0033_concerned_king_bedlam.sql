CREATE TABLE "get_app_contacts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"phone" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
