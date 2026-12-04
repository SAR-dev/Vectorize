CREATE TABLE "filter_subscriptions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"filter_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"cadence" text DEFAULT 'daily' NOT NULL,
	"last_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "filter_subscriptions_cadence_check" CHECK ("filter_subscriptions"."cadence" in ('daily', 'weekly'))
);
--> statement-breakpoint
ALTER TABLE "filter_subscriptions" ADD CONSTRAINT "filter_subscriptions_filter_id_saved_filters_id_fk" FOREIGN KEY ("filter_id") REFERENCES "public"."saved_filters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "filter_subscriptions" ADD CONSTRAINT "filter_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "filter_subscriptions_filter_user_unique" ON "filter_subscriptions" USING btree ("filter_id","user_id");--> statement-breakpoint
CREATE INDEX "filter_subscriptions_user_idx" ON "filter_subscriptions" USING btree ("user_id");