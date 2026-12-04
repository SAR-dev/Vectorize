CREATE TYPE "public"."field_type" AS ENUM('text', 'textarea', 'number', 'select', 'multi_select', 'date', 'checkbox', 'user', 'url');--> statement-breakpoint
CREATE TABLE "issue_field_values" (
	"issue_id" uuid NOT NULL,
	"field_id" uuid NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "issue_field_values_issue_id_field_id_pk" PRIMARY KEY("issue_id","field_id")
);
--> statement-breakpoint
CREATE TABLE "project_fields" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"key" varchar(40) NOT NULL,
	"name" text NOT NULL,
	"type" "field_type" NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"required" boolean DEFAULT false NOT NULL,
	"position" integer NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_issue_types" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"key" varchar(20) NOT NULL,
	"name" text NOT NULL,
	"base_type" "issue_type" NOT NULL,
	"icon" text DEFAULT 'task' NOT NULL,
	"color" text,
	"position" integer NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issues" ADD COLUMN "issue_type_id" uuid;--> statement-breakpoint
INSERT INTO "project_issue_types" ("id", "project_id", "key", "name", "base_type", "icon", "position", "is_default")
SELECT gen_random_uuid(), p."id", t."key", t."name", t."base_type"::"issue_type", t."icon", t."position", t."is_default"
FROM "projects" p
CROSS JOIN (VALUES
  ('epic', 'Epic', 'epic', 'epic', 0, false),
  ('story', 'Story', 'story', 'story', 1, false),
  ('task', 'Task', 'task', 'task', 2, true),
  ('bug', 'Bug', 'bug', 'bug', 3, false),
  ('subtask', 'Subtask', 'subtask', 'subtask', 4, false)
) AS t("key", "name", "base_type", "icon", "position", "is_default");--> statement-breakpoint
UPDATE "issues" i
SET "issue_type_id" = t."id"
FROM "project_issue_types" t
WHERE t."project_id" = i."project_id" AND t."base_type" = i."type";--> statement-breakpoint
ALTER TABLE "issues" ALTER COLUMN "issue_type_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "issue_field_values" ADD CONSTRAINT "issue_field_values_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_field_values" ADD CONSTRAINT "issue_field_values_field_id_project_fields_id_fk" FOREIGN KEY ("field_id") REFERENCES "public"."project_fields"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_fields" ADD CONSTRAINT "project_fields_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_issue_types" ADD CONSTRAINT "project_issue_types_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "issue_field_values_field_idx" ON "issue_field_values" USING btree ("field_id");--> statement-breakpoint
CREATE UNIQUE INDEX "project_fields_project_key_unique" ON "project_fields" USING btree ("project_id","key");--> statement-breakpoint
CREATE INDEX "project_fields_project_position_idx" ON "project_fields" USING btree ("project_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "project_issue_types_project_key_unique" ON "project_issue_types" USING btree ("project_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "project_issue_types_project_name_unique" ON "project_issue_types" USING btree ("project_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "project_issue_types_one_default" ON "project_issue_types" USING btree ("project_id") WHERE "project_issue_types"."is_default" and "project_issue_types"."archived_at" is null;--> statement-breakpoint
CREATE INDEX "project_issue_types_project_position_idx" ON "project_issue_types" USING btree ("project_id","position");--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_issue_type_id_project_issue_types_id_fk" FOREIGN KEY ("issue_type_id") REFERENCES "public"."project_issue_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "issues_issue_type_idx" ON "issues" USING btree ("issue_type_id");