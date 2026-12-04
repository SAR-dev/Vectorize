CREATE TABLE "automation_rule_runs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"rule_id" uuid,
	"project_id" uuid NOT NULL,
	"issue_id" uuid,
	"trigger" text NOT NULL,
	"status" text NOT NULL,
	"reason" text,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "automation_rules" ADD COLUMN "conditions" jsonb DEFAULT '{"mode":"all","items":[]}'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "automation_rules"
SET "conditions" = jsonb_build_object(
  'mode', 'all',
  'items', coalesce((
    SELECT jsonb_agg(item)
    FROM (
      SELECT jsonb_build_object('type', 'issue_type', 'issueTypeId', "condition_issue_type_id") AS item
      WHERE "condition_issue_type_id" IS NOT NULL
      UNION ALL
      SELECT jsonb_build_object('type', 'priority', 'priority', "condition_priority"::text)
      WHERE "condition_priority" IS NOT NULL
    ) AS conditions
  ), '[]'::jsonb)
)
WHERE "condition_issue_type_id" IS NOT NULL OR "condition_priority" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "automation_rule_runs" ADD CONSTRAINT "automation_rule_runs_rule_id_automation_rules_id_fk" FOREIGN KEY ("rule_id") REFERENCES "public"."automation_rules"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_rule_runs" ADD CONSTRAINT "automation_rule_runs_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_rule_runs" ADD CONSTRAINT "automation_rule_runs_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "automation_rule_runs_rule_created_idx" ON "automation_rule_runs" USING btree ("rule_id","created_at");--> statement-breakpoint
CREATE INDEX "automation_rule_runs_project_created_idx" ON "automation_rule_runs" USING btree ("project_id","created_at");