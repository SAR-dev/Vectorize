import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const citext = customType<{ data: string; driverData: string }>({
  dataType: () => "citext",
});

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
});

const inet = customType<{ data: string; driverData: string }>({
  dataType: () => "inet",
});

const tsvector = customType<{ data: string; driverData: string }>({
  dataType: () => "tsvector",
});

export const userStatus = pgEnum("user_status", ["invited", "active", "deactivated"]);
export const memberRole = pgEnum("member_role", ["viewer", "editor", "admin"]);
export const resourceType = pgEnum("resource_type", ["project", "space"]);
export const statusCategory = pgEnum("status_category", ["todo", "in_progress", "done"]);
export const issueType = pgEnum("issue_type", ["epic", "story", "task", "bug", "subtask"]);
export const fieldType = pgEnum("field_type", [
  "text",
  "textarea",
  "number",
  "select",
  "multi_select",
  "date",
  "checkbox",
  "user",
  "url",
]);
export const issuePriority = pgEnum("issue_priority", [
  "lowest",
  "low",
  "medium",
  "high",
  "highest",
]);
export const linkType = pgEnum("link_type", ["blocks", "relates", "duplicates"]);
export const sprintState = pgEnum("sprint_state", ["planned", "active", "closed"]);

export type UserStatus = (typeof userStatus.enumValues)[number];
export type MemberRole = (typeof memberRole.enumValues)[number];
export type ResourceType = (typeof resourceType.enumValues)[number];
export type StatusCategory = (typeof statusCategory.enumValues)[number];
export type IssueType = (typeof issueType.enumValues)[number];
export type FieldType = (typeof fieldType.enumValues)[number];
export type IssuePriority = (typeof issuePriority.enumValues)[number];
export type LinkType = (typeof linkType.enumValues)[number];
export type SprintState = (typeof sprintState.enumValues)[number];
export type TransitionRules = {
  requireAssignee?: boolean;
  requireComment?: boolean;
};

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    email: citext("email").notNull().unique(),
    name: text("name").notNull(),
    avatarAttachmentId: uuid("avatar_attachment_id"),
    isAdmin: boolean("is_admin").notNull().default(false),
    status: userStatus("status").notNull().default("invited"),
    isPlaceholder: boolean("is_placeholder").notNull().default(false),
    timezone: text("timezone"),
    locale: text("locale").$type<"en" | "ja">(),
    prefs: jsonb("prefs").$type<Record<string, unknown>>().notNull().default({}),
    externalSource: text("external_source"),
    externalId: text("external_id"),
    totpSecret: bytea("totp_secret"),
    totpEnabledAt: timestamp("totp_enabled_at", { withTimezone: true }),
    totpLastStep: integer("totp_last_step"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (table) => [
    check("users_locale_check", sql`${table.locale} in ('en', 'ja')`),
    uniqueIndex("users_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
    check(
      "users_external_source_check",
      sql`${table.externalId} is null or ${table.externalSource} is not null`,
    ),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: bytea("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    mfaPending: boolean("mfa_pending").notNull().default(false),
    userAgent: text("user_agent"),
    ip: inet("ip"),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;

export const loginTokens = pgTable(
  "login_tokens",
  {
    id: uuid("id").primaryKey(),
    email: citext("email").notNull(),
    tokenHash: bytea("token_hash").notNull().unique(),
    codeHash: bytea("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    ip: inet("ip"),
  },
  (table) => [index("login_tokens_email_created_idx").on(table.email, table.createdAt)],
);

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    resourceType: resourceType("resource_type").notNull(),
    resourceId: uuid("resource_id").notNull(),
    role: memberRole("role").notNull(),
  },
  (table) => [
    uniqueIndex("memberships_user_resource_unique").on(
      table.userId,
      table.resourceType,
      table.resourceId,
    ),
    index("memberships_resource_idx").on(table.resourceType, table.resourceId),
  ],
);

export const groups = pgTable(
  "groups",
  {
    id: uuid("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("groups_name_unique").on(sql`lower(${table.name})`)],
);

export const groupMembers = pgTable(
  "group_members",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.userId] }),
    index("group_members_user_idx").on(table.userId),
  ],
);

export const groupResourceRoles = pgTable(
  "group_resource_roles",
  {
    id: uuid("id").primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    resourceType: resourceType("resource_type").notNull(),
    resourceId: uuid("resource_id").notNull(),
    role: memberRole("role").notNull(),
  },
  (table) => [
    uniqueIndex("group_resource_roles_unique").on(
      table.groupId,
      table.resourceType,
      table.resourceId,
    ),
    index("group_resource_roles_resource_idx").on(table.resourceType, table.resourceId),
  ],
);

export const apiTokens = pgTable(
  "api_tokens",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    tokenHash: text("token_hash").notNull(),
    scope: text("scope").notNull().default("read_write"),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("api_tokens_hash_unique").on(table.tokenHash),
    index("api_tokens_user_idx").on(table.userId),
  ],
);

export const automationRules = pgTable(
  "automation_rules",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    trigger: text("trigger").notNull().default("issue_created"),
    conditions: jsonb("conditions")
      .$type<{ mode: "all" | "any"; items: Array<Record<string, unknown>> }>()
      .notNull()
      .default({ mode: "all", items: [] }),
    conditionIssueTypeId: uuid("condition_issue_type_id").references(() => projectIssueTypes.id, {
      onDelete: "set null",
    }),
    conditionPriority: issuePriority("condition_priority"),
    assignUserId: uuid("assign_user_id").references(() => users.id, { onDelete: "set null" }),
    assignToReporter: boolean("assign_to_reporter").notNull().default(false),
    setPriority: issuePriority("set_priority"),
    setStatusId: uuid("set_status_id").references(() => statuses.id, { onDelete: "set null" }),
    notifyUserId: uuid("notify_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("automation_rules_project_enabled_idx").on(table.projectId, table.enabled)],
);

export const automationRuleRuns = pgTable(
  "automation_rule_runs",
  {
    id: uuid("id").primaryKey(),
    ruleId: uuid("rule_id").references(() => automationRules.id, { onDelete: "set null" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    issueId: uuid("issue_id").references(() => issues.id, { onDelete: "set null" }),
    trigger: text("trigger").notNull(),
    status: text("status").notNull(),
    reason: text("reason"),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("automation_rule_runs_rule_created_idx").on(table.ruleId, table.createdAt),
    index("automation_rule_runs_project_created_idx").on(table.projectId, table.createdAt),
  ],
);

export const issueSecurityLevels = pgTable(
  "issue_security_levels",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("issue_security_levels_name_unique").on(table.projectId, sql`lower(${table.name})`),
  ],
);

export const issueSecurityMembers = pgTable(
  "issue_security_members",
  {
    id: uuid("id").primaryKey(),
    levelId: uuid("level_id")
      .notNull()
      .references(() => issueSecurityLevels.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    groupId: uuid("group_id").references(() => groups.id, { onDelete: "cascade" }),
  },
  (table) => [
    check(
      "issue_security_members_one_subject",
      sql`((${table.userId} is not null)::int + (${table.groupId} is not null)::int) = 1`,
    ),
    uniqueIndex("issue_security_members_user_unique")
      .on(table.levelId, table.userId)
      .where(sql`${table.userId} is not null`),
    uniqueIndex("issue_security_members_group_unique")
      .on(table.levelId, table.groupId)
      .where(sql`${table.groupId} is not null`),
  ],
);

export const webhooks = pgTable(
  "webhooks",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    url: text("url").notNull(),
    secret: text("secret").notNull(),
    events: jsonb("events").$type<string[]>().notNull().default([]),
    enabled: boolean("enabled").notNull().default(true),
    failureCount: integer("failure_count").notNull().default(0),
    disabledAt: timestamp("disabled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("webhooks_project_idx").on(table.projectId)],
);

export const webhookDeliveries = pgTable(
  "webhook_deliveries",
  {
    id: uuid("id").primaryKey(),
    webhookId: uuid("webhook_id")
      .notNull()
      .references(() => webhooks.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    status: text("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
    responseStatus: integer("response_status"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  },
  (table) => [
    index("webhook_deliveries_pending_idx").on(table.status, table.nextAttemptAt),
    index("webhook_deliveries_webhook_created_idx").on(table.webhookId, table.createdAt),
  ],
);

export const apiIdempotencyKeys = pgTable(
  "api_idempotency_keys",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    method: text("method").notNull(),
    path: text("path").notNull(),
    responseStatus: integer("response_status").notNull(),
    responseBody: jsonb("response_body").$type<unknown>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("api_idempotency_keys_user_key_unique").on(table.userId, table.key),
    index("api_idempotency_keys_created_idx").on(table.createdAt),
  ],
);

export const boardViews = pgTable(
  "board_views",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    swimlane: text("swimlane").notNull().default("none"),
    hiddenStatusIds: jsonb("hidden_status_ids").$type<string[]>().notNull().default([]),
    shared: boolean("shared").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("board_views_user_project_name_unique").on(
      table.userId,
      table.projectId,
      sql`lower(${table.name})`,
    ),
    index("board_views_user_project_idx").on(table.userId, table.projectId),
  ],
);

export const projectRoles = pgTable(
  "project_roles",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    baseRole: memberRole("base_role").notNull().default("viewer"),
    extraPermissions: jsonb("extra_permissions").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("project_roles_name_unique").on(table.projectId, sql`lower(${table.name})`),
  ],
);

export const projectRoleMembers = pgTable(
  "project_role_members",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => projectRoles.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.roleId, table.userId] }),
    index("project_role_members_user_idx").on(table.userId),
  ],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_events_created_idx").on(table.createdAt),
    index("audit_events_resource_idx").on(table.resourceType, table.resourceId),
    index("audit_events_actor_idx").on(table.actorId),
  ],
);

export const dashboardWidgets = pgTable(
  "dashboard_widgets",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("dashboard_widgets_user_position_idx").on(table.userId, table.position)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.key, table.windowStart] })],
);

export const components = pgTable(
  "components",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    leadId: uuid("lead_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("components_project_name_unique").on(table.projectId, table.name),
    index("components_project_idx").on(table.projectId),
  ],
);

export const projectVersions = pgTable(
  "project_versions",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    releaseDate: date("release_date"),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("project_versions_project_name_unique").on(table.projectId, table.name),
    index("project_versions_project_idx").on(table.projectId),
  ],
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey(),
    key: varchar("key", { length: 10 }).notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    defaultRole: memberRole("default_role"),
    defaultSecurityLevelId: uuid("default_security_level_id"),
    estimateUnit: text("estimate_unit").notNull().default("points"),
    boardSwimlane: text("board_swimlane").notNull().default("none"),
    permissionScheme: jsonb("permission_scheme")
      .$type<Record<string, Array<"viewer" | "editor" | "admin">>>()
      .notNull()
      .default({}),
    issueCounter: integer("issue_counter").notNull().default(0),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    externalSource: text("external_source"),
    externalId: text("external_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("projects_key_check", sql`${table.key} ~ '^[A-Z][A-Z0-9]{1,9}$'`),
    check("projects_estimate_unit_check", sql`${table.estimateUnit} in ('points', 'hours')`),
    check(
      "projects_board_swimlane_check",
      sql`${table.boardSwimlane} in ('none', 'assignee', 'priority', 'epic')`,
    ),
    uniqueIndex("projects_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

export const projectIssueTypes = pgTable(
  "project_issue_types",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    key: varchar("key", { length: 20 }).notNull(),
    name: text("name").notNull(),
    baseType: issueType("base_type").notNull(),
    icon: text("icon").notNull().default("task"),
    color: text("color"),
    position: integer("position").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("project_issue_types_project_key_unique").on(table.projectId, table.key),
    uniqueIndex("project_issue_types_project_name_unique").on(
      table.projectId,
      sql`lower(${table.name})`,
    ),
    uniqueIndex("project_issue_types_one_default")
      .on(table.projectId)
      .where(sql`${table.isDefault} and ${table.archivedAt} is null`),
    index("project_issue_types_project_position_idx").on(table.projectId, table.position),
  ],
);

export const projectFields = pgTable(
  "project_fields",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    key: varchar("key", { length: 40 }).notNull(),
    name: text("name").notNull(),
    type: fieldType("type").notNull(),
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
    required: boolean("required").notNull().default(false),
    position: integer("position").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("project_fields_project_key_unique").on(table.projectId, table.key),
    index("project_fields_project_position_idx").on(table.projectId, table.position),
  ],
);

export const projectEvents = pgTable(
  "project_events",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("project_events_project_created_idx").on(table.projectId, table.createdAt)],
);

export const statuses = pgTable(
  "statuses",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: statusCategory("category").notNull(),
    color: text("color"),
    position: integer("position").notNull(),
    isInitial: boolean("is_initial").notNull().default(false),
    wipLimit: integer("wip_limit"),
    boardHidden: boolean("board_hidden").notNull().default(false),
    externalId: text("external_id"),
  },
  (table) => [
    uniqueIndex("statuses_project_name_unique").on(table.projectId, table.name),
    uniqueIndex("statuses_one_initial").on(table.projectId).where(sql`${table.isInitial}`),
    index("statuses_project_position_idx").on(table.projectId, table.position),
  ],
);

export const transitions = pgTable(
  "transitions",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name"),
    fromStatusId: uuid("from_status_id").references(() => statuses.id, { onDelete: "cascade" }),
    toStatusId: uuid("to_status_id")
      .notNull()
      .references(() => statuses.id, { onDelete: "cascade" }),
    rules: jsonb("rules").$type<TransitionRules>().notNull().default({}),
  },
  (table) => [
    unique("transitions_project_from_to_unique")
      .on(table.projectId, table.fromStatusId, table.toStatusId)
      .nullsNotDistinct(),
  ],
);

export const sprints = pgTable(
  "sprints",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    goal: text("goal"),
    startDate: date("start_date"),
    endDate: date("end_date"),
    state: sprintState("state").notNull().default("planned"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    externalId: text("external_id"),
  },
  (table) => [
    uniqueIndex("sprints_one_active").on(table.projectId).where(sql`${table.state} = 'active'`),
    index("sprints_project_start_idx").on(table.projectId, table.startDate),
    check(
      "sprints_dates_check",
      sql`${table.endDate} is null or ${table.startDate} is null or ${table.endDate} >= ${table.startDate}`,
    ),
  ],
);

export const sprintDailyStats = pgTable(
  "sprint_daily_stats",
  {
    sprintId: uuid("sprint_id")
      .notNull()
      .references(() => sprints.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    scope: numeric("scope").notNull(),
    remaining: numeric("remaining").notNull(),
    issueCount: integer("issue_count").notNull(),
    remainingCount: integer("remaining_count").notNull(),
  },
  (table) => [primaryKey({ columns: [table.sprintId, table.day] })],
);

export const issues = pgTable(
  "issues",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id),
    number: integer("number").notNull(),
    type: issueType("type").notNull().default("task"),
    issueTypeId: uuid("issue_type_id")
      .notNull()
      .references(() => projectIssueTypes.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    body: jsonb("body").$type<Record<string, unknown>>(),
    bodyText: text("body_text").notNull().default(""),
    statusId: uuid("status_id")
      .notNull()
      .references(() => statuses.id),
    assigneeId: uuid("assignee_id").references(() => users.id),
    reporterId: uuid("reporter_id").references(() => users.id),
    priority: issuePriority("priority").notNull().default("medium"),
    estimate: numeric("estimate", { precision: 8, scale: 2 }),
    remainingEstimate: numeric("remaining_estimate", { precision: 8, scale: 2 }),
    startDate: date("start_date"),
    dueDate: date("due_date"),
    parentId: uuid("parent_id").references((): AnyPgColumn => issues.id, { onDelete: "cascade" }),
    sprintId: uuid("sprint_id").references(() => sprints.id, { onDelete: "set null" }),
    componentId: uuid("component_id").references(() => components.id, { onDelete: "set null" }),
    fixVersionId: uuid("fix_version_id").references(() => projectVersions.id, {
      onDelete: "set null",
    }),
    affectsVersionId: uuid("affects_version_id").references(() => projectVersions.id, {
      onDelete: "set null",
    }),
    securityLevelId: uuid("security_level_id").references(() => issueSecurityLevels.id, {
      onDelete: "set null",
    }),
    rank: text("rank").notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    version: integer("version").notNull().default(1),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('simple', search_title), 'A') || setweight(to_tsvector('simple', search_body), 'B')`,
    ),
    externalSource: text("external_source"),
    externalId: text("external_id"),
    externalUrl: text("external_url"),
    externalUpdatedAt: timestamp("external_updated_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("issues_project_number_unique").on(table.projectId, table.number),
    check(
      "issues_dates_check",
      sql`${table.dueDate} is null or ${table.startDate} is null or ${table.dueDate} >= ${table.startDate}`,
    ),
    index("issues_project_status_idx")
      .on(table.projectId, table.statusId)
      .where(sql`${table.deletedAt} is null`),
    index("issues_project_rank_idx")
      .on(table.projectId, table.rank)
      .where(sql`${table.deletedAt} is null`),
    index("issues_assignee_idx").on(table.assigneeId).where(sql`${table.deletedAt} is null`),
    index("issues_sprint_rank_idx")
      .on(table.sprintId, table.rank)
      .where(sql`${table.deletedAt} is null`),
    index("issues_project_updated_idx")
      .on(table.projectId, table.updatedAt, table.id)
      .where(sql`${table.deletedAt} is null`),
    index("issues_project_created_idx")
      .on(table.projectId, table.createdAt, table.id)
      .where(sql`${table.deletedAt} is null`),
    index("issues_sprint_id_idx").on(table.sprintId),
    index("issues_issue_type_idx").on(table.issueTypeId),
    index("issues_parent_idx").on(table.parentId),
    index("issues_search_idx").using("gin", table.searchVector),
    index("issues_title_trgm_idx").using("gin", sql`${table.title} gin_trgm_ops`),
    uniqueIndex("issues_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

export const worklogs = pgTable(
  "worklogs",
  {
    id: uuid("id").primaryKey(),
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    timeSpentSeconds: integer("time_spent_seconds").notNull(),
    comment: text("comment"),
    externalSource: text("external_source"),
    externalId: text("external_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("worklogs_time_spent_check", sql`${table.timeSpentSeconds} > 0`),
    index("worklogs_issue_started_idx").on(table.issueId, table.startedAt),
    index("worklogs_author_started_idx").on(table.authorId, table.startedAt),
    uniqueIndex("worklogs_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

export const issueFieldValues = pgTable(
  "issue_field_values",
  {
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    fieldId: uuid("field_id")
      .notNull()
      .references(() => projectFields.id, { onDelete: "restrict" }),
    value: jsonb("value").$type<unknown>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.issueId, table.fieldId] }),
    index("issue_field_values_field_idx").on(table.fieldId),
  ],
);

export const issueKeyAliases = pgTable("issue_key_aliases", {
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id),
  key: text("key").primaryKey(),
  issueId: uuid("issue_id")
    .notNull()
    .references(() => issues.id),
});

export const issueLinks = pgTable(
  "issue_links",
  {
    id: uuid("id").primaryKey(),
    sourceIssueId: uuid("source_issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    targetIssueId: uuid("target_issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    type: linkType("type").notNull(),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("issue_links_unique").on(table.sourceIssueId, table.targetIssueId, table.type),
    check("issue_links_not_self", sql`${table.sourceIssueId} <> ${table.targetIssueId}`),
    index("issue_links_target_idx").on(table.targetIssueId),
  ],
);

export const labels = pgTable(
  "labels",
  {
    id: uuid("id").primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color"),
  },
  (table) => [uniqueIndex("labels_project_name_unique").on(table.projectId, table.name)],
);

export const issueLabels = pgTable(
  "issue_labels",
  {
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    labelId: uuid("label_id")
      .notNull()
      .references(() => labels.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.issueId, table.labelId] }),
    index("issue_labels_label_idx").on(table.labelId),
  ],
);

export const issueEvents = pgTable(
  "issue_events",
  {
    id: uuid("id").primaryKey(),
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => users.id),
    type: text("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("issue_events_issue_created_idx").on(table.issueId, table.createdAt)],
);

export const savedFilters = pgTable(
  "saved_filters",
  {
    id: uuid("id").primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    query: text("query").notNull(),
    view: text("view").notNull().default("list"),
    shared: boolean("shared").notNull().default(false),
    pinned: boolean("pinned").notNull().default(false),
  },
  (table) => [
    index("saved_filters_owner_project_idx").on(table.ownerId, table.projectId),
    uniqueIndex("saved_filters_owner_project_name_unique").on(
      table.ownerId,
      table.projectId,
      table.name,
    ),
  ],
);

export const filterSubscriptions = pgTable(
  "filter_subscriptions",
  {
    id: uuid("id").primaryKey(),
    filterId: uuid("filter_id")
      .notNull()
      .references(() => savedFilters.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cadence: text("cadence").notNull().default("daily"),
    deliveryHour: integer("delivery_hour").notNull().default(9),
    deliveryWeekday: integer("delivery_weekday").notNull().default(1),
    lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("filter_subscriptions_filter_user_unique").on(table.filterId, table.userId),
    index("filter_subscriptions_user_idx").on(table.userId),
    check("filter_subscriptions_cadence_check", sql`${table.cadence} in ('daily', 'weekly')`),
    check(
      "filter_subscriptions_hour_check",
      sql`${table.deliveryHour} >= 0 and ${table.deliveryHour} <= 23`,
    ),
    check(
      "filter_subscriptions_weekday_check",
      sql`${table.deliveryWeekday} >= 0 and ${table.deliveryWeekday} <= 6`,
    ),
  ],
);

export const spaces = pgTable(
  "spaces",
  {
    id: uuid("id").primaryKey(),
    key: varchar("key", { length: 10 }).notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    defaultRole: memberRole("default_role"),
    permissionScheme: jsonb("permission_scheme")
      .$type<Record<string, Array<"viewer" | "editor" | "admin">>>()
      .notNull()
      .default({}),
    homePageId: uuid("home_page_id"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    externalSource: text("external_source"),
    externalId: text("external_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("spaces_key_check", sql`${table.key} ~ '^[A-Z][A-Z0-9]{1,9}$'`),
    uniqueIndex("spaces_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

export const pages = pgTable(
  "pages",
  {
    id: uuid("id").primaryKey(),
    spaceId: uuid("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => pages.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    body: jsonb("body").$type<Record<string, unknown>>().notNull(),
    bodyText: text("body_text").notNull().default(""),
    rank: text("rank").notNull(),
    version: integer("version").notNull().default(1),
    tags: text("tags").array().notNull().default([]),
    isTemplate: boolean("is_template").notNull().default(false),
    createdBy: uuid("created_by").references(() => users.id),
    updatedBy: uuid("updated_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    searchTitle: text("search_title").notNull().default(""),
    searchBody: text("search_body").notNull().default(""),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('simple', search_title), 'A') || setweight(to_tsvector('simple', search_body), 'B')`,
    ),
    externalSource: text("external_source"),
    externalId: text("external_id"),
    externalUrl: text("external_url"),
    externalUpdatedAt: timestamp("external_updated_at", { withTimezone: true }),
  },
  (table) => [
    index("pages_space_parent_rank_idx")
      .on(table.spaceId, table.parentId, table.rank)
      .where(sql`${table.deletedAt} is null`),
    index("pages_space_rank_idx")
      .on(table.spaceId, table.rank)
      .where(sql`${table.deletedAt} is null`),
    index("pages_parent_id_idx").on(table.parentId),
    index("pages_search_idx").using("gin", table.searchVector),
    index("pages_title_trgm_idx").using("gin", sql`${table.title} gin_trgm_ops`),
    uniqueIndex("pages_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

export const pageVersions = pgTable(
  "page_versions",
  {
    id: uuid("id").primaryKey(),
    pageId: uuid("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    title: text("title").notNull(),
    body: jsonb("body").$type<Record<string, unknown>>().notNull(),
    authorId: uuid("author_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("page_versions_page_version_unique").on(table.pageId, table.version)],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey(),
    issueId: uuid("issue_id").references(() => issues.id, { onDelete: "cascade" }),
    pageId: uuid("page_id").references(() => pages.id, { onDelete: "cascade" }),
    parentCommentId: uuid("parent_comment_id").references((): AnyPgColumn => comments.id, {
      onDelete: "cascade",
    }),
    authorId: uuid("author_id").references(() => users.id),
    body: jsonb("body").$type<Record<string, unknown>>().notNull(),
    bodyText: text("body_text").notNull().default(""),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    externalSource: text("external_source"),
    externalId: text("external_id"),
  },
  (table) => [
    check(
      "comments_parent_check",
      sql`((${table.issueId} is not null)::int + (${table.pageId} is not null)::int) = 1`,
    ),
    index("comments_issue_created_idx").on(table.issueId, table.createdAt),
    index("comments_page_created_idx").on(table.pageId, table.createdAt),
    index("comments_parent_comment_idx").on(table.parentCommentId),
    uniqueIndex("comments_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey(),
    issueId: uuid("issue_id").references(() => issues.id, { onDelete: "cascade" }),
    pageId: uuid("page_id").references(() => pages.id, { onDelete: "cascade" }),
    uploaderId: uuid("uploader_id").references(() => users.id),
    filename: text("filename").notNull(),
    mime: text("mime").notNull(),
    size: bigint("size", { mode: "number" }).notNull(),
    storageKey: text("storage_key").notNull(),
    sha256: bytea("sha256"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    externalSource: text("external_source"),
    externalId: text("external_id"),
  },
  (table) => [
    check(
      "attachments_parent_check",
      sql`((${table.issueId} is not null)::int + (${table.pageId} is not null)::int) = 1`,
    ),
    index("attachments_issue_idx").on(table.issueId),
    index("attachments_page_idx").on(table.pageId),
    uniqueIndex("attachments_external_unique")
      .on(table.externalSource, table.externalId)
      .where(sql`${table.externalId} is not null`),
  ],
);

export const entityLinks = pgTable(
  "entity_links",
  {
    sourceType: text("source_type").notNull(),
    sourceId: uuid("source_id").notNull(),
    targetType: text("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.sourceType, table.sourceId, table.targetType, table.targetId],
    }),
    index("entity_links_target_idx").on(table.targetType, table.targetId),
  ],
);

export const watchers = pgTable(
  "watchers",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    issueId: uuid("issue_id").references(() => issues.id, { onDelete: "cascade" }),
    pageId: uuid("page_id").references(() => pages.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("watchers_user_issue_unique")
      .on(table.userId, table.issueId)
      .where(sql`${table.issueId} is not null`),
    uniqueIndex("watchers_user_page_unique")
      .on(table.userId, table.pageId)
      .where(sql`${table.pageId} is not null`),
    index("watchers_issue_idx").on(table.issueId),
    index("watchers_page_idx").on(table.pageId),
    check(
      "watchers_one_parent",
      sql`((${table.issueId} is not null)::int + (${table.pageId} is not null)::int) = 1`,
    ),
  ],
);

export const importRuns = pgTable(
  "import_runs",
  {
    id: uuid("id").primaryKey(),
    source: text("source").notNull(),
    status: text("status").notNull(),
    dryRun: boolean("dry_run").notNull().default(false),
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
    stats: jsonb("stats").$type<Record<string, unknown>>().notNull().default({}),
    startedBy: uuid("started_by").references(() => users.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("import_runs_status_created_idx").on(table.status, table.createdAt),
    index("import_runs_created_idx").on(table.createdAt),
  ],
);

export const importItems = pgTable(
  "import_items",
  {
    id: uuid("id").primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => importRuns.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    externalId: text("external_id").notNull(),
    internalId: uuid("internal_id"),
    outcome: text("outcome").notNull(),
    message: text("message"),
  },
  (table) => [
    index("import_items_run_outcome_idx").on(table.runId, table.outcome),
    uniqueIndex("import_items_run_kind_external_unique").on(
      table.runId,
      table.kind,
      table.externalId,
    ),
  ],
);

export const importSecrets = pgTable("import_secrets", {
  runId: uuid("run_id")
    .primaryKey()
    .references(() => importRuns.id, { onDelete: "cascade" }),
  ciphertext: bytea("ciphertext").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    actorId: uuid("actor_id").references(() => users.id),
    issueId: uuid("issue_id").references(() => issues.id, { onDelete: "cascade" }),
    pageId: uuid("page_id").references(() => pages.id, { onDelete: "cascade" }),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    readAt: timestamp("read_at", { withTimezone: true }),
    emailedAt: timestamp("emailed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("notifications_user_read_created_idx").on(table.userId, table.readAt, table.createdAt),
    index("notifications_user_created_idx").on(table.userId, table.createdAt),
    index("notifications_issue_idx").on(table.issueId),
    index("notifications_page_idx").on(table.pageId),
    index("notifications_pending_email_idx")
      .on(table.createdAt)
      .where(sql`${table.emailedAt} is null and ${table.issueId} is not null`),
    check(
      "notifications_at_most_one_parent",
      sql`((${table.issueId} is not null)::int + (${table.pageId} is not null)::int) <= 1`,
    ),
  ],
);

export type Project = typeof projects.$inferSelect;
export type ProjectIssueType = typeof projectIssueTypes.$inferSelect;
export type ProjectField = typeof projectFields.$inferSelect;
export type ProjectEvent = typeof projectEvents.$inferSelect;
export type IssueFieldValue = typeof issueFieldValues.$inferSelect;
export type Worklog = typeof worklogs.$inferSelect;
export type Group = typeof groups.$inferSelect;
export type GroupMember = typeof groupMembers.$inferSelect;
export type GroupResourceRole = typeof groupResourceRoles.$inferSelect;
export type ApiToken = typeof apiTokens.$inferSelect;
export type AutomationRule = typeof automationRules.$inferSelect;
export type AutomationRuleRun = typeof automationRuleRuns.$inferSelect;
export type IssueSecurityLevel = typeof issueSecurityLevels.$inferSelect;
export type IssueSecurityMember = typeof issueSecurityMembers.$inferSelect;
export type Webhook = typeof webhooks.$inferSelect;
export type WebhookDelivery = typeof webhookDeliveries.$inferSelect;
export type ApiIdempotencyKey = typeof apiIdempotencyKeys.$inferSelect;
export type DashboardWidget = typeof dashboardWidgets.$inferSelect;
export type BoardView = typeof boardViews.$inferSelect;
export type ProjectRole = typeof projectRoles.$inferSelect;
export type ProjectRoleMember = typeof projectRoleMembers.$inferSelect;
export type AuditEvent = typeof auditEvents.$inferSelect;
export type FilterSubscription = typeof filterSubscriptions.$inferSelect;
export type Status = typeof statuses.$inferSelect;
export type Transition = typeof transitions.$inferSelect;
export type Space = typeof spaces.$inferSelect;
export type Page = typeof pages.$inferSelect;
export type PageVersion = typeof pageVersions.$inferSelect;
export type ImportRun = typeof importRuns.$inferSelect;
export type ImportItem = typeof importItems.$inferSelect;
export type ImportSecret = typeof importSecrets.$inferSelect;
