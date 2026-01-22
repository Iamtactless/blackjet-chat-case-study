ALTER TABLE "user_pet_assistance_animal" ADD COLUMN "assistance_animal_proof_url" varchar(255);--> statement-breakpoint
ALTER TABLE "user_special_needs" ADD COLUMN "infant_age_proof_url" varchar(255);--> statement-breakpoint
ALTER TABLE "user_pet_assistance_animal" DROP COLUMN "proof_of_assistance_animal_url";--> statement-breakpoint
ALTER TABLE "user_special_needs" DROP COLUMN "proof_of_age_url";