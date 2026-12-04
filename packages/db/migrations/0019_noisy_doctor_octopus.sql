CREATE TABLE "issue_security_levels" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_security_members" (
	"id" uuid PRIMARY KEY NOT NULL,
	"level_id" uuid NOT NULL,
	"user_id" uuid,
	"group_id" uuid,
	CONSTRAINT "issue_security_members_one_subject" CHECK ((("issue_security_members"."user_id" is not null)::int + ("issue_security_members"."group_id" is not null)::int) = 1)
);
--> statement-breakpoint
ALTER TABLE "issues" ADD COLUMN "security_level_id" uuid;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "permission_scheme" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "issue_security_levels" ADD CONSTRAINT "issue_security_levels_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_security_members" ADD CONSTRAINT "issue_security_members_level_id_issue_security_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."issue_security_levels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_security_members" ADD CONSTRAINT "issue_security_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_security_members" ADD CONSTRAINT "issue_security_members_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "issue_security_levels_name_unique" ON "issue_security_levels" USING btree ("project_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "issue_security_members_user_unique" ON "issue_security_members" USING btree ("level_id","user_id") WHERE "issue_security_members"."user_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "issue_security_members_group_unique" ON "issue_security_members" USING btree ("level_id","group_id") WHERE "issue_security_members"."group_id" is not null;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_security_level_id_issue_security_levels_id_fk" FOREIGN KEY ("security_level_id") REFERENCES "public"."issue_security_levels"("id") ON DELETE set null ON UPDATE no action;