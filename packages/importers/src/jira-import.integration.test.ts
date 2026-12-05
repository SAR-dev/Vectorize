import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createProject, newId } from "@app/core";
import { createDatabase, type Database, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { LocalStorage } from "@app/storage";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { executeJiraDryRun } from "./jira-dry-run";
import { FixtureJiraSource, type JiraFixture } from "./jira-fixture-source";
import { executeJiraImport } from "./jira-import";

const adf = (text: string) => ({
  type: "doc",
  version: 1,
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

const fixture: JiraFixture = {
  project: { id: "10000", key: "JIRA", name: "Jira Demo" },
  statuses: [
    { id: "1", name: "To Do", category: "todo" },
    { id: "2", name: "In Progress", category: "in_progress" },
    { id: "3", name: "Done", category: "done" },
  ],
  issueTypes: [
    { id: "10", name: "Epic", hierarchyLevel: 1 },
    { id: "11", name: "Story", hierarchyLevel: 0 },
    { id: "12", name: "Sub-task", subtask: true, hierarchyLevel: -1 },
    { id: "13", name: "Bug", hierarchyLevel: 0 },
  ],
  fields: [
    {
      id: "customfield_10030",
      name: "Severity",
      custom: true,
      schema: { type: "string", custom: "select" },
      allowedValues: [{ id: "sev-1", value: "High" }],
    },
  ],
  sprints: [
    {
      id: 1,
      name: "Sprint 1",
      state: "active",
      startDate: "2026-01-01T00:00:00.000Z",
      endDate: "2026-01-14T00:00:00.000Z",
      goal: "Ship the import",
    },
  ],
  issues: [
    {
      id: "1001",
      key: "JIRA-1",
      fields: {
        summary: "エピックの概要",
        description: adf("Epic description"),
        status: { id: "1", name: "To Do", statusCategory: { key: "new" } },
        issuetype: { id: "10", name: "Epic", hierarchyLevel: 1 },
        priority: { name: "High" },
        assignee: { accountId: "acc-1", displayName: "Alice" },
        reporter: { accountId: "acc-2", displayName: "Bob" },
        created: "2026-01-01T09:00:00.000Z",
        updated: "2026-01-02T09:00:00.000Z",
        labels: ["backend"],
        components: [{ name: "API" }],
        fixVersions: [{ name: "1.0" }],
        versions: [{ name: "0.9" }],
        issuelinks: [
          {
            id: "link-1",
            type: { name: "Blocks" },
            outwardIssue: { id: "1002", key: "JIRA-2" },
          },
        ],
      },
    },
    {
      id: "1002",
      key: "JIRA-2",
      fields: {
        summary: "ストーリーの概要",
        description: adf("Story description"),
        status: { id: "2", name: "In Progress", statusCategory: { key: "indeterminate" } },
        issuetype: { id: "11", name: "Story" },
        priority: { name: "Medium" },
        assignee: { accountId: "acc-1", displayName: "Alice" },
        reporter: { accountId: "acc-2", displayName: "Bob" },
        created: "2026-01-03T09:00:00.000Z",
        updated: "2026-01-04T09:00:00.000Z",
        customfield_10030: { value: "High" },
        parent: { id: "1001", key: "JIRA-1" },
        customfield_10020: [{ id: 1, name: "Sprint 1" }],
        attachment: [
          {
            id: "att-1",
            filename: "design.txt",
            mimeType: "text/plain",
            size: 5,
            content: "https://example.atlassian.net/secure/attachment/att-1/design.txt",
          },
        ],
      },
    },
    {
      id: "1003",
      key: "JIRA-3",
      fields: {
        summary: "サブタスク",
        description: adf("Subtask description"),
        status: { id: "1", name: "To Do", statusCategory: { key: "new" } },
        issuetype: { id: "12", name: "Sub-task", subtask: true, hierarchyLevel: -1 },
        priority: { name: "Low" },
        created: "2026-01-05T09:00:00.000Z",
        updated: "2026-01-06T09:00:00.000Z",
        parent: { id: "1002", key: "JIRA-2" },
      },
    },
  ],
  comments: {
    "JIRA-2": [
      {
        id: "comment-1",
        author: { accountId: "acc-2", displayName: "Bob" },
        body: adf("確認してください"),
        created: "2026-01-04T10:00:00.000Z",
        updated: "2026-01-04T10:00:00.000Z",
      },
    ],
  },
  watchers: {
    "JIRA-2": [{ accountId: "acc-1", displayName: "Alice" }],
  },
  worklogs: {
    "JIRA-2": [
      {
        id: "worklog-1",
        author: { accountId: "acc-1", displayName: "Alice" },
        started: "2026-01-04T11:00:00.000Z",
        timeSpentSeconds: 3600,
        comment: adf("Imported work"),
      },
    ],
  },
  attachments: {
    "att-1": { base64: Buffer.from("hello").toString("base64"), contentType: "text/plain" },
  },
};

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: ReturnType<typeof createDatabase>["sql"];

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:16-alpine")
    .withDatabase("app")
    .withUsername("app")
    .withPassword("app")
    .start();
  const connection = createDatabase(container.getConnectionUri(), { max: 5 });
  await runMigrations(container.getConnectionUri());
  db = connection.db;
  sql = connection.sql;
}, 180_000);

afterAll(async () => {
  await sql?.end();
  await container?.stop();
});

beforeEach(async () => {
  await sql`truncate table import_items, import_secrets, import_runs, issues, projects, users cascade`;
});

async function fixtureSetup() {
  const [owner] = await db
    .insert(users)
    .values({ id: newId(), email: "owner@example.com", name: "Owner", status: "active" })
    .returning();
  if (!owner) throw new Error("owner missing");
  const project = await db.transaction((tx) =>
    createProject(tx, {
      name: "Imported Jira",
      key: "JIRA2",
      access: "private",
      creatorId: owner.id,
      workflow: "simple",
    }),
  );
  return { owner, project: project.project };
}

describe("Jira importer", () => {
  it("dry-runs, imports hierarchy, comments, links, attachments, and is idempotent", async () => {
    const owner = await fixtureSetup();
    const source = new FixtureJiraSource(fixture);
    const storageRoot = await mkdtemp(path.join(tmpdir(), "vectorize-jira-"));

    try {
      const dry = await executeJiraDryRun(db, {
        source,
        projectKey: "JIRA",
        baseUrl: "https://example.atlassian.net",
        startedBy: owner.owner.id,
      });
      expect(dry.report.issueCount).toBe(3);
      expect(dry.report.attachmentCount).toBe(1);
      expect(dry.report.labels).toContain("backend");

      const first = await executeJiraImport(db, {
        source,
        projectKey: "JIRA",
        baseUrl: "https://example.atlassian.net",
        ownerId: owner.owner.id,
        targetProjectKey: "JIRA2",
        storage: new LocalStorage(storageRoot),
      });
      expect(first).toMatchObject({
        issues: 3,
        created: 3,
        updated: 0,
        skipped: 0,
        failed: 0,
        comments: 1,
        attachments: 1,
        worklogs: 1,
        links: 1,
      });

      const second = await executeJiraImport(db, {
        source,
        projectKey: "JIRA",
        baseUrl: "https://example.atlassian.net",
        ownerId: owner.owner.id,
        targetProjectKey: "JIRA2",
        storage: new LocalStorage(storageRoot),
      });
      expect(second).toMatchObject({
        issues: 3,
        created: 0,
        updated: 0,
        skipped: 3,
        failed: 0,
      });

      const rows = (await sql`
        select number, title, parent_id, external_id
        from issues
        where project_id = ${owner.project.id}
        order by number
      `) as Array<{ number: number; title: string; parent_id: string | null; external_id: string }>;
      expect(rows.map((row) => `JIRA2-${row.number}`)).toEqual(["JIRA2-1", "JIRA2-2", "JIRA2-3"]);
      expect(rows[1]?.title).toBe("ストーリーの概要");
      expect(rows[1]?.parent_id).toBe(
        (await sql`select id from issues where external_id = '1001'`)[0]?.id,
      );
      expect(rows[2]?.parent_id).toBe(
        (await sql`select id from issues where external_id = '1002'`)[0]?.id,
      );

      const [alias] = (await sql`
        select key from issue_key_aliases where key = 'JIRA-1'
      `) as Array<{ key: string }>;
      expect(alias?.key).toBe("JIRA-1");

      const [comment] = (await sql`
        select body_text, external_id from comments where external_id = 'comment-1'
      `) as Array<{ body_text: string; external_id: string }>;
      expect(comment?.body_text).toContain("確認してください");

      const [attachment] = (await sql`
        select external_id from attachments where external_id = 'att-1'
      `) as Array<{ external_id: string }>;
      expect(attachment?.external_id).toBe("att-1");

      const [worklog] = (await sql`
        select time_spent_seconds, comment from worklogs where external_id = 'worklog-1'
      `) as Array<{ time_spent_seconds: number; comment: string | null }>;
      expect(worklog?.time_spent_seconds).toBe(3600);
      expect(worklog?.comment).toContain("Imported work");

      const [watcher] = (await sql`
        select count(*)::int as count from watchers
      `) as Array<{ count: number }>;
      expect(watcher?.count).toBeGreaterThan(0);

      const [fieldValue] = (await sql`
        select v.value, f.name
        from issue_field_values v
        join project_fields f on f.id = v.field_id
        where f.name = 'Severity'
      `) as Array<{ value: unknown; name: string }>;
      expect(JSON.stringify(fieldValue?.value)).toContain("sev-1");

      const [secrets] = await sql`select count(*)::int as count from import_secrets`;
      expect(secrets?.count).toBe(0);
    } finally {
      await rm(storageRoot, { recursive: true, force: true });
    }
  });
});
