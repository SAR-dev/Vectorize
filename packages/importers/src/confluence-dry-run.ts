import {
  createImportRun,
  deleteImportSecret,
  publishImportEvent,
  saveImportSecret,
  updateImportRun,
} from "@app/core";
import type { Database } from "@app/db";
import { type ConfluenceDiscovery, type ConfluenceSource, discoverConfluence } from "./confluence";

export type ConfluenceDryRunInput = {
  source: ConfluenceSource;
  baseUrl: string;
  spaceKeys?: string[];
  startedBy?: string | null;
  credentials?: { email: string; token: string } | null;
  appSecret?: string;
};

export type ConfluenceDryRunResult = {
  runId: string;
  report: ConfluenceDiscovery;
};

/**
 * Runs discovery through the same run/status/secret lifecycle as the future commit importer.
 * Domain rows are never written in this path.
 */
export async function executeConfluenceDryRun(
  db: Database,
  input: ConfluenceDryRunInput,
): Promise<ConfluenceDryRunResult> {
  const run = await db.transaction((tx) =>
    createImportRun(tx, {
      source: "confluence_cloud",
      dryRun: true,
      config: {
        baseUrl: input.baseUrl,
        spaceKeys: input.spaceKeys ?? [],
      },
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
    const report = await discoverConfluence(input.source, { spaceKeys: input.spaceKeys });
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
        processed: report.totalPages,
        total: report.totalPages,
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
        finishedAt: new Date(),
        stats: { error: error instanceof Error ? error.message : "unknown error" },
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
