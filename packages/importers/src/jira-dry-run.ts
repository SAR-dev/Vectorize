import {
  createImportRun,
  deleteImportSecret,
  publishImportEvent,
  saveImportSecret,
  updateImportRun,
} from "@app/core";
import type { Database } from "@app/db";
import type { JiraSource } from "./jira";
import { discoverJira, type JiraDiscovery } from "./jira-discovery";

export type JiraDryRunInput = {
  source: JiraSource;
  projectKey: string;
  baseUrl: string;
  startedBy?: string | null;
  credentials?: { email: string; token: string } | null;
  appSecret?: string;
  signal?: AbortSignal;
};

export type JiraDryRunResult = {
  runId: string;
  report: JiraDiscovery;
};

export async function executeJiraDryRun(
  db: Database,
  input: JiraDryRunInput,
): Promise<JiraDryRunResult> {
  const run = await db.transaction((tx) =>
    createImportRun(tx, {
      source: "jira_cloud",
      dryRun: true,
      config: { baseUrl: input.baseUrl, projectKey: input.projectKey },
      startedBy: input.startedBy ?? null,
    }),
  );

  if (input.credentials) {
    const appSecret = input.appSecret;
    if (!appSecret) {
      throw new Error("APP_SECRET is required to store import credentials");
    }
    await db.transaction((tx) =>
      saveImportSecret(tx, {
        runId: run.id,
        plaintext: JSON.stringify(input.credentials),
        appSecret,
      }),
    );
  }

  await db.transaction(async (tx) => {
    await updateImportRun(tx, {
      runId: run.id,
      status: "running",
      startedAt: new Date(),
    });
    await publishImportEvent(tx, {
      type: "import",
      runId: run.id,
      status: "running",
      phase: "discovering",
      processed: 0,
      total: 0,
      errors: 0,
    });
  });

  try {
    const report = await discoverJira(input.source, {
      projectKey: input.projectKey,
      signal: input.signal,
    });
    await db.transaction(async (tx) => {
      await updateImportRun(tx, {
        runId: run.id,
        status: "succeeded",
        stats: report,
        finishedAt: new Date(),
      });
      await publishImportEvent(tx, {
        type: "import",
        runId: run.id,
        status: "succeeded",
        phase: "complete",
        processed: report.issueCount,
        total: report.issueCount,
        errors: report.warnings.length,
      });
    });
    await db.transaction((tx) => deleteImportSecret(tx, run.id));
    return { runId: run.id, report };
  } catch (error) {
    await db.transaction(async (tx) => {
      await updateImportRun(tx, {
        runId: run.id,
        status: "failed",
        stats: { error: error instanceof Error ? error.message : "unknown error" },
        finishedAt: new Date(),
      });
      await publishImportEvent(tx, {
        type: "import",
        runId: run.id,
        status: "failed",
        phase: "failed",
        processed: 0,
        total: 0,
        errors: 1,
      });
    });
    await db.transaction((tx) => deleteImportSecret(tx, run.id));
    throw error;
  }
}
