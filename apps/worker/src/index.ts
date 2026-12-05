import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "@app/config";
import {
  deleteImportSecret,
  getImportRun,
  purgeAuditEvents,
  purgeDeletedIssues,
  readImportSecret,
  rebalanceRanks,
  recordSprintSnapshot,
  reindexSearch,
} from "@app/core";
import { createDatabase, projects, sprints, users } from "@app/db";
import { loadRootEnv } from "@app/db/load-env";
import { runMigrations } from "@app/db/migrate";
import {
  AtlassianClient,
  ConfluenceClient,
  type ConfluenceSource,
  executeConfluenceDryRun,
  executeConfluenceImport,
  executeJiraDryRun,
  executeJiraImport,
  FixtureConfluenceSource,
  FixtureJiraSource,
  JiraClient,
} from "@app/importers";
import { LocalStorage } from "@app/storage";
import { and, eq, sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { sendFilterDigests } from "./digests";
import { purgeOrphanFiles } from "./files";
import { sendCoalescedNotifications, sendNotificationDigests } from "./notifications";
import { sendWebhookDeliveries } from "./webhooks";

const COMMANDS = [
  "db:migrate",
  "admin:create --email <email>",
  "ranks:rebalance [--project KEY]",
  "sprints:snapshot",
  "digests:send",
  "webhooks:send",
  "search:reindex [--batch 1000]",
  "files:orphans [--hours 24]",
  "trash:purge [--days 30]",
  "worker",
  "scheduler",
  "import:confluence [--config <file>] [--fixture <dir>] [--dry-run] [--resume <run-id>]",
  "import:jira [--config <file>] [--fixture <dir>] [--dry-run] [--resume <run-id>]",
  "help",
] as const;

function printHelp(): void {
  console.log("Usage: pnpm app <command>");
  for (const command of COMMANDS) {
    console.log(`  ${command}`);
  }
}

const HEARTBEAT_FILE = "/tmp/vectorize-worker-heartbeat";

async function touchHeartbeat(): Promise<void> {
  try {
    await writeFile(HEARTBEAT_FILE, new Date().toISOString());
  } catch {
    // Health checks are advisory; never stop a job because /tmp is unavailable.
  }
}

function msUntilNextUtcHour(hour: number): number {
  const now = new Date();
  const next = new Date(now);
  next.setUTCHours(hour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setUTCDate(next.getUTCDate() + 1);
  }
  return next.getTime() - now.getTime();
}

function databaseUrl(): string {
  loadRootEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required");
  }
  return url;
}

async function migrate(): Promise<void> {
  await runMigrations(databaseUrl());
  console.log("Migrations applied");
}

async function createAdmin(email: string): Promise<void> {
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });

  try {
    const [user] = await db
      .insert(users)
      .values({
        id: uuidv7(),
        email,
        name: email.split("@")[0] ?? "Admin",
        isAdmin: true,
        status: "active",
      })
      .onConflictDoUpdate({
        target: users.email,
        set: { isAdmin: true, status: "active" },
      })
      .returning();

    if (!user) {
      throw new Error("Could not create the admin user");
    }

    console.log(`Admin ready: ${user.email}`);
  } finally {
    await sql.end();
  }
}

async function rebalanceProjectRanks(projectKey?: string): Promise<void> {
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });

  try {
    const rows = projectKey
      ? await db.select().from(projects).where(eq(projects.key, projectKey.toUpperCase()))
      : await db.select().from(projects);

    if (rows.length === 0) {
      throw new Error(projectKey ? `Project ${projectKey} not found` : "No projects found");
    }

    for (const project of rows) {
      const count = await db.transaction((tx) => rebalanceRanks(tx, project.id));
      console.log(`Rebalanced ${count} issue ranks in ${project.key}`);
    }
  } finally {
    await sql.end();
  }
}

async function snapshotActiveSprints(): Promise<void> {
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });

  try {
    const rows = await db.select().from(sprints).where(eq(sprints.state, "active"));

    for (const sprint of rows) {
      await db.transaction((tx) => recordSprintSnapshot(tx, sprint.id));
      console.log(`Recorded snapshot for ${sprint.name}`);
    }
  } finally {
    await sql.end();
  }
}

async function sendDigestsNow(): Promise<void> {
  const env = parseEnv();
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });
  try {
    const sent = await sendFilterDigests(db, env);
    console.log(`Sent ${sent} saved-filter digest email(s)`);
  } finally {
    await sql.end();
  }
}

async function sendWebhooksNow(): Promise<void> {
  const env = parseEnv();
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });
  try {
    const sent = await sendWebhookDeliveries(db, env);
    console.log(`Delivered ${sent} webhook request(s)`);
  } finally {
    await sql.end();
  }
}

async function reindexAllSearch(batchSize: number): Promise<void> {
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });

  try {
    const started = Date.now();
    const result = await reindexSearch(db, {
      batchSize,
      onProgress: (progress) =>
        console.log(`Reindexed ${progress.issues} issues and ${progress.pages} pages`),
    });
    console.log(
      `Search reindex complete: ${result.issues} issues, ${result.pages} pages in ${Math.round(
        (Date.now() - started) / 1000,
      )}s`,
    );
  } finally {
    await sql.end();
  }
}

async function purgeOrphanStorage(hours: number): Promise<void> {
  loadRootEnv();
  const env = parseEnv(process.env);
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });

  try {
    const removed = await purgeOrphanFiles(db, env, new Date(), hours);
    console.log(`Removed ${removed} unreferenced storage file(s)`);
  } finally {
    await sql.end();
  }
}

async function purgeSensitiveRows(): Promise<void> {
  const { db, sql: client } = createDatabase(databaseUrl(), { max: 1 });

  try {
    await db.execute(sql`delete from rate_limits where window_start < now() - interval '1 day'`);
    await db.execute(sql`delete from login_tokens where expires_at < now() - interval '1 day'`);
    await db.execute(sql`delete from sessions where expires_at < now()`);
    await db.execute(sql`delete from import_secrets where created_at < now() - interval '7 days'`);
    console.log("Purged expired sessions, login tokens, rate limits, and stale import secrets");
  } finally {
    await client.end();
  }
}

async function purgeTrash(days: number): Promise<void> {
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });

  try {
    const before = new Date(Date.now() - days * 86_400_000);
    const count = await db.transaction((tx) => purgeDeletedIssues(tx, { before }));
    console.log(`Purged ${count} issue(s) deleted before ${before.toISOString().slice(0, 10)}`);
  } finally {
    await sql.end();
  }
}

type ConfluenceCliConfig = {
  baseUrl: string;
  spaceKeys?: string[];
  includeVersionHistory?: boolean;
  userOverrides?: Record<string, string>;
  spaceKeyMap?: Record<string, string>;
};

async function importConfluence(
  configPath: string | null,
  dryRun: boolean,
  fixturePath: string | null,
  resumeRunId: string | null,
): Promise<void> {
  const { db, sql } = createDatabase(databaseUrl(), { max: 2 });

  try {
    const resumed = resumeRunId ? await getImportRun(db, resumeRunId) : null;
    if (resumeRunId && !resumed) {
      throw new Error("Import run not found");
    }

    const raw = configPath
      ? (JSON.parse(await readFile(configPath, "utf8")) as Partial<ConfluenceCliConfig>)
      : ((resumed?.config ?? {}) as Partial<ConfluenceCliConfig>);

    if (resumed) {
      raw.baseUrl = String(resumed.config.baseUrl ?? raw.baseUrl);
      raw.spaceKeys = Array.isArray(resumed.config.spaceKeys)
        ? (resumed.config.spaceKeys as string[])
        : raw.spaceKeys;
      raw.spaceKeyMap =
        resumed.config.spaceKeyMap && typeof resumed.config.spaceKeyMap === "object"
          ? (resumed.config.spaceKeyMap as Record<string, string>)
          : raw.spaceKeyMap;
      raw.userOverrides =
        resumed.config.userOverrides && typeof resumed.config.userOverrides === "object"
          ? (resumed.config.userOverrides as Record<string, string>)
          : raw.userOverrides;
      raw.includeVersionHistory = resumed.config.includeVersionHistory !== false;
    }

    if (typeof raw.baseUrl !== "string" || !raw.baseUrl.startsWith("https://")) {
      throw new Error("config.baseUrl must be an HTTPS URL");
    }
    if (raw.spaceKeys !== undefined && !Array.isArray(raw.spaceKeys)) {
      throw new Error("config.spaceKeys must be an array");
    }

    const appSecret = process.env.APP_SECRET;
    let email = process.env.ATLASSIAN_EMAIL;
    let token = process.env.ATLASSIAN_TOKEN;
    let source: ConfluenceSource;
    let credentials: { email: string; token: string } | null = null;

    if (!fixturePath && resumeRunId && (!email || !token) && appSecret) {
      const stored = await readImportSecret(db, { runId: resumeRunId, appSecret });
      if (stored) {
        const parsed = JSON.parse(stored) as { email?: unknown; token?: unknown };
        email = typeof parsed.email === "string" ? parsed.email : email;
        token = typeof parsed.token === "string" ? parsed.token : token;
      }
    }

    if (fixturePath) {
      source = await FixtureConfluenceSource.load(fixturePath);
    } else {
      if (!email || !token || !appSecret) {
        throw new Error("ATLASSIAN_EMAIL, ATLASSIAN_TOKEN, and APP_SECRET are required");
      }
      source = new ConfluenceClient(
        new AtlassianClient({
          baseUrl: raw.baseUrl,
          email,
          apiToken: token,
        }),
      );
      credentials = { email, token };
    }

    if (dryRun) {
      const result = await executeConfluenceDryRun(db, {
        source,
        baseUrl: raw.baseUrl,
        spaceKeys: raw.spaceKeys,
        startedBy: null,
        credentials,
        appSecret,
      });

      console.log(JSON.stringify({ runId: result.runId, dryRun: true, ...result.report }, null, 2));
      return;
    }

    const [owner] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        resumed?.startedBy
          ? eq(users.id, resumed.startedBy)
          : and(eq(users.status, "active"), eq(users.isAdmin, true)),
      )
      .limit(1);

    if (!owner) {
      throw new Error("An active instance admin is required to own imported spaces");
    }

    const result = await executeConfluenceImport(db, {
      source,
      baseUrl: raw.baseUrl,
      spaceKeys: raw.spaceKeys,
      ownerId: owner.id,
      credentials,
      appSecret,
      includeVersionHistory: raw.includeVersionHistory !== false,
      storage: new LocalStorage(process.env.STORAGE_LOCAL_PATH ?? "/data/files"),
      resumeRunId: resumeRunId ?? undefined,
      userOverrides: raw.userOverrides,
      spaceKeyMap: raw.spaceKeyMap,
    });

    console.log(JSON.stringify({ dryRun: false, ...result }, null, 2));
  } finally {
    if (resumeRunId) {
      await db.transaction((tx) => deleteImportSecret(tx, resumeRunId)).catch(() => undefined);
    }
    await sql.end();
  }
}

type JiraCliConfig = {
  baseUrl?: string;
  projectKey?: string;
  targetProjectId?: string;
  targetProjectKey?: string;
  includeAttachments?: boolean;
};

async function importJira(
  configPath: string | null,
  dryRun: boolean,
  fixturePath: string | null,
  resumeRunId: string | null,
): Promise<void> {
  if (!configPath && !resumeRunId) {
    throw new Error("import:jira requires --config or --resume");
  }
  const { db, sql } = createDatabase(databaseUrl(), { max: 2 });
  try {
    const resumed = resumeRunId ? await getImportRun(db, resumeRunId) : null;
    if (resumeRunId && !resumed) {
      throw new Error("Import run not found");
    }
    const raw = configPath
      ? (JSON.parse(await readFile(configPath, "utf8")) as JiraCliConfig)
      : ((resumed?.config ?? {}) as JiraCliConfig);
    if (typeof raw.baseUrl !== "string" || !raw.baseUrl.startsWith("https://")) {
      throw new Error("config.baseUrl must be an HTTPS URL");
    }
    if (typeof raw.projectKey !== "string" || !raw.projectKey.trim()) {
      throw new Error("config.projectKey is required");
    }

    const appSecret = process.env.APP_SECRET;
    let source: FixtureJiraSource | JiraClient;
    let credentials: { email: string; token: string } | null = null;

    if (fixturePath) {
      source = await FixtureJiraSource.load(fixturePath);
    } else {
      const email = process.env.ATLASSIAN_EMAIL;
      const token = process.env.ATLASSIAN_TOKEN;
      if (!email || !token || !appSecret) {
        throw new Error("ATLASSIAN_EMAIL, ATLASSIAN_TOKEN, and APP_SECRET are required");
      }
      source = new JiraClient({ baseUrl: raw.baseUrl, email, apiToken: token });
      credentials = { email, token };
    }

    if (dryRun) {
      const result = await executeJiraDryRun(db, {
        source,
        projectKey: raw.projectKey,
        baseUrl: raw.baseUrl,
        startedBy: null,
        credentials,
        appSecret,
      });
      console.log(JSON.stringify({ runId: result.runId, dryRun: true, ...result.report }, null, 2));
      return;
    }

    const [owner] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        resumed?.startedBy
          ? eq(users.id, resumed.startedBy)
          : and(eq(users.status, "active"), eq(users.isAdmin, true)),
      )
      .limit(1);
    if (!owner) {
      throw new Error("An active instance admin is required to own imported issues");
    }

    const result = await executeJiraImport(db, {
      source,
      projectKey: raw.projectKey,
      baseUrl: raw.baseUrl,
      ownerId: owner.id,
      targetProjectId: raw.targetProjectId,
      targetProjectKey: raw.targetProjectKey,
      credentials,
      appSecret,
      includeAttachments: raw.includeAttachments !== false,
      storage: new LocalStorage(process.env.STORAGE_LOCAL_PATH ?? "/data/files"),
    });
    console.log(JSON.stringify({ dryRun: false, ...result }, null, 2));
  } finally {
    await sql.end();
  }
}

async function startWorker(): Promise<void> {
  const url = databaseUrl();
  const env = parseEnv();
  const { db, sql } = createDatabase(url, { max: 2 });
  let stopped = false;

  const tick = async () => {
    try {
      const sent = await sendCoalescedNotifications(db, env);
      if (sent > 0) {
        console.log(`Sent ${sent} coalesced notification email(s)`);
      }
      const hooks = await sendWebhookDeliveries(db, env);
      if (hooks > 0) {
        console.log(`Delivered ${hooks} webhook request(s)`);
      }
    } catch (error) {
      console.error("[worker] notification email tick failed", error);
    }
  };

  await tick();
  await touchHeartbeat();
  const timer = setInterval(() => {
    if (!stopped) {
      void touchHeartbeat().then(tick);
    }
  }, 60_000);

  await new Promise<void>((resolve) => {
    const shutdown = (): void => {
      stopped = true;
      clearInterval(timer);
      process.off("SIGINT", shutdown);
      process.off("SIGTERM", shutdown);
      void sql.end().finally(resolve);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });
}

async function startScheduler(): Promise<void> {
  const url = databaseUrl();
  const env = parseEnv();
  const { db, sql } = createDatabase(url, { max: 2 });
  let stopped = false;
  let maintenanceTimer: NodeJS.Timeout | null = null;

  const emailTick = async () => {
    try {
      const sent = await sendCoalescedNotifications(db, env);
      if (sent > 0) {
        console.log(`Sent ${sent} coalesced notification email(s)`);
      }
      const digests = await sendNotificationDigests(db, env);
      if (digests > 0) {
        console.log(`Sent ${digests} notification digest email(s)`);
      }
      const hooks = await sendWebhookDeliveries(db, env);
      if (hooks > 0) {
        console.log(`Delivered ${hooks} webhook request(s)`);
      }
      const filterDigests = await sendFilterDigests(db, env);
      if (filterDigests > 0) {
        console.log(`Sent ${filterDigests} saved-filter digest email(s)`);
      }
    } catch (error) {
      console.error("[scheduler] email tick failed", error);
    }
    await touchHeartbeat();
  };

  const runStep = async (name: string, task: () => Promise<void>) => {
    const started = Date.now();
    try {
      await task();
      console.log(`[scheduler] ${name} finished in ${Math.round((Date.now() - started) / 1000)}s`);
    } catch (error) {
      console.error(`[scheduler] ${name} failed`, error);
    }
  };

  const runMaintenance = async () => {
    console.log("[scheduler] daily maintenance started");
    await runStep("sensitive row purge", () => purgeSensitiveRows());
    await runStep("trash purge", () => purgeTrash(30));
    await runStep("sprint snapshots", () => snapshotActiveSprints());
    await runStep("rank rebalance", () => rebalanceProjectRanks());
    await runStep("search reindex", () => reindexAllSearch(1_000));
    await runStep("orphan files", () => purgeOrphanStorage(24));
    await runStep("audit retention", async () => {
      const removed = await purgeAuditEvents(db, new Date(Date.now() - 365 * 86_400_000));
      if (removed > 0) console.log(`[scheduler] purged ${removed} audit event(s)`);
    });
    await touchHeartbeat();
    console.log("[scheduler] daily maintenance finished");
  };

  const scheduleMaintenance = () => {
    maintenanceTimer = setTimeout(async () => {
      if (stopped) {
        return;
      }
      await runMaintenance();
      if (!stopped) {
        scheduleMaintenance();
      }
    }, msUntilNextUtcHour(3));
  };

  await emailTick();
  scheduleMaintenance();
  console.log("[scheduler] running; maintenance starts at 03:00 UTC");

  const timer = setInterval(() => {
    if (!stopped) {
      void emailTick();
    }
  }, 60_000);

  await new Promise<void>((resolve) => {
    const shutdown = (): void => {
      stopped = true;
      clearInterval(timer);
      if (maintenanceTimer) {
        clearTimeout(maintenanceTimer);
      }
      process.off("SIGINT", shutdown);
      process.off("SIGTERM", shutdown);
      void sql.end().finally(resolve);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case "db:migrate":
      await migrate();
      break;
    case "admin:create": {
      const emailIndex = args.indexOf("--email");
      const email = emailIndex >= 0 ? args[emailIndex + 1] : undefined;
      if (!email) {
        throw new Error("admin:create requires --email");
      }
      await createAdmin(email);
      break;
    }
    case "ranks:rebalance": {
      const projectIndex = args.indexOf("--project");
      const projectKey = projectIndex >= 0 ? args[projectIndex + 1] : undefined;
      await rebalanceProjectRanks(projectKey);
      break;
    }
    case "sprints:snapshot":
      await snapshotActiveSprints();
      break;
    case "digests:send":
      await sendDigestsNow();
      break;
    case "webhooks:send":
      await sendWebhooksNow();
      break;
    case "search:reindex": {
      const batchIndex = args.indexOf("--batch");
      const batch = batchIndex >= 0 ? Number(args[batchIndex + 1]) : 1_000;
      if (!Number.isInteger(batch) || batch < 1) {
        throw new Error("search:reindex --batch must be a positive integer");
      }
      await reindexAllSearch(batch);
      break;
    }
    case "files:orphans": {
      const hoursIndex = args.indexOf("--hours");
      const hours = hoursIndex >= 0 ? Number(args[hoursIndex + 1]) : 24;
      if (!Number.isInteger(hours) || hours < 1) {
        throw new Error("files:orphans --hours must be a positive integer");
      }
      await purgeOrphanStorage(hours);
      break;
    }
    case "trash:purge": {
      const daysIndex = args.indexOf("--days");
      const days = daysIndex >= 0 ? Number(args[daysIndex + 1]) : 30;
      if (!Number.isInteger(days) || days < 1) {
        throw new Error("trash:purge --days must be a positive integer");
      }
      await purgeTrash(days);
      break;
    }
    case "worker":
      await startWorker();
      break;
    case "scheduler":
      await startScheduler();
      break;
    case "import:jira": {
      const configIndex = args.indexOf("--config");
      const configPath = configIndex >= 0 ? (args[configIndex + 1] ?? null) : null;
      const fixtureIndex = args.indexOf("--fixture");
      const fixturePath = fixtureIndex >= 0 ? (args[fixtureIndex + 1] ?? null) : null;
      const resumeIndex = args.indexOf("--resume");
      const resumeRunId = resumeIndex >= 0 ? (args[resumeIndex + 1] ?? null) : null;
      await importJira(configPath, args.includes("--dry-run"), fixturePath, resumeRunId);
      break;
    }
    case "import:confluence": {
      const configIndex = args.indexOf("--config");
      const configPath = configIndex >= 0 ? (args[configIndex + 1] ?? null) : null;
      const fixtureIndex = args.indexOf("--fixture");
      const fixturePath = fixtureIndex >= 0 ? (args[fixtureIndex + 1] ?? null) : null;
      const resumeIndex = args.indexOf("--resume");
      const resumeRunId = resumeIndex >= 0 ? (args[resumeIndex + 1] ?? null) : null;
      if (!configPath && !resumeRunId) {
        throw new Error("import:confluence requires --config or --resume");
      }
      await importConfluence(configPath, args.includes("--dry-run"), fixturePath, resumeRunId);
      break;
    }
    case undefined:
    case "help":
      printHelp();
      break;
    default:
      printHelp();
      process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
