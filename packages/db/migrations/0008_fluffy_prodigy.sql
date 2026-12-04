ALTER TABLE "statuses" ADD COLUMN "wip_limit" integer;--> statement-breakpoint
ALTER TABLE "statuses" ADD COLUMN "board_hidden" boolean DEFAULT false NOT NULL;