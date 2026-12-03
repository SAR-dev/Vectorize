ALTER TABLE "issues" DROP CONSTRAINT "issues_parent_id_issues_id_fk";
--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_parent_id_issues_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_parent_comment_idx" ON "comments" USING btree ("parent_comment_id");--> statement-breakpoint
CREATE INDEX "import_runs_created_idx" ON "import_runs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "issue_labels_label_idx" ON "issue_labels" USING btree ("label_id");--> statement-breakpoint
CREATE INDEX "issues_project_updated_idx" ON "issues" USING btree ("project_id","updated_at","id") WHERE "issues"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "issues_project_created_idx" ON "issues" USING btree ("project_id","created_at","id") WHERE "issues"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "issues_sprint_id_idx" ON "issues" USING btree ("sprint_id");--> statement-breakpoint
CREATE INDEX "notifications_user_created_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_issue_idx" ON "notifications" USING btree ("issue_id");--> statement-breakpoint
CREATE INDEX "notifications_page_idx" ON "notifications" USING btree ("page_id");--> statement-breakpoint
CREATE INDEX "notifications_pending_email_idx" ON "notifications" USING btree ("created_at") WHERE "notifications"."emailed_at" is null and "notifications"."issue_id" is not null;--> statement-breakpoint
CREATE INDEX "pages_space_rank_idx" ON "pages" USING btree ("space_id","rank") WHERE "pages"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "pages_parent_id_idx" ON "pages" USING btree ("parent_id");--> statement-breakpoint
CREATE UNIQUE INDEX "projects_external_unique" ON "projects" USING btree ("external_source","external_id") WHERE "projects"."external_id" is not null;--> statement-breakpoint
CREATE INDEX "saved_filters_owner_project_idx" ON "saved_filters" USING btree ("owner_id","project_id");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_filters_owner_project_name_unique" ON "saved_filters" USING btree ("owner_id","project_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "spaces_external_unique" ON "spaces" USING btree ("external_source","external_id") WHERE "spaces"."external_id" is not null;--> statement-breakpoint
CREATE INDEX "sprints_project_start_idx" ON "sprints" USING btree ("project_id","start_date");--> statement-breakpoint
CREATE INDEX "watchers_issue_idx" ON "watchers" USING btree ("issue_id");--> statement-breakpoint
CREATE INDEX "watchers_page_idx" ON "watchers" USING btree ("page_id");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_at_most_one_parent" CHECK ((("notifications"."issue_id" is not null)::int + ("notifications"."page_id" is not null)::int) <= 1);--> statement-breakpoint
ALTER TABLE "sprints" ADD CONSTRAINT "sprints_dates_check" CHECK ("sprints"."end_date" is null or "sprints"."start_date" is null or "sprints"."end_date" >= "sprints"."start_date");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_external_source_check" CHECK ("users"."external_id" is null or "users"."external_source" is not null);--> statement-breakpoint
ALTER TABLE "watchers" ADD CONSTRAINT "watchers_one_parent" CHECK ((("watchers"."issue_id" is not null)::int + ("watchers"."page_id" is not null)::int) = 1);