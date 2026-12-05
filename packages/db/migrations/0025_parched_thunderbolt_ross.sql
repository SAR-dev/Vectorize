ALTER TABLE "worklogs" ADD COLUMN "external_source" text;--> statement-breakpoint
ALTER TABLE "worklogs" ADD COLUMN "external_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "worklogs_external_unique" ON "worklogs" USING btree ("external_source","external_id") WHERE "worklogs"."external_id" is not null;