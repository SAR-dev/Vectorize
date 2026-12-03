import {
  createImportRun,
  createPage,
  createSpace,
  deleteImportSecret,
  deletePage,
  getPageByExternalId,
  getSpaceByExternalId,
  getSpaceByKey,
  normalizeProjectKey,
  projectKeyError,
  publishImportEvent,
  recordImportItem,
  restorePage,
  saveImportSecret,
  setSpaceHomePage,
  updateImportRun,
  updatePage,
  updateSpace,
} from "@app/core";
import type { Database } from "@app/db";
import type { ConfluencePageItem, ConfluenceSource, ConfluenceSpace } from "./confluence";
import { confluenceBodyToDoc } from "./confluence-content";

export type ConfluenceImportInput = {
  source: ConfluenceSource;
  baseUrl: string;
  spaceKeys?: string[];
  ownerId: string;
  credentials?: { email: string; token: string } | null;
  appSecret?: string;
};

export type ConfluenceImportResult = {
  runId: string;
  spaces: number;
  pages: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  warnings: string[];
};

type Counters = {
  spaces: number;
  pages: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  warnings: string[];
};

async function publish(
  db: Database,
  event: {
    runId: string;
    status: "running" | "succeeded" | "failed";
    phase: string;
    kind?: string;
    processed: number;
    total: number;
    errors: number;
  },
): Promise<void> {
  await db.transaction((tx) => publishImportEvent(tx, { type: "import", ...event }));
}

function sourceUpdatedAt(page: ConfluencePageItem): Date | null {
  const value = page.version?.createdAt;
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function orderPages(pages: ConfluencePageItem[]): ConfluencePageItem[] {
  const byParent = new Map<string | null, ConfluencePageItem[]>();
  for (const page of pages) {
    const key = page.parentId ?? null;
    const group = byParent.get(key) ?? [];
    group.push(page);
    byParent.set(key, group);
  }

  const ordered: ConfluencePageItem[] = [];
  const seen = new Set<string>();

  function visit(parentId: string | null) {
    for (const page of byParent.get(parentId) ?? []) {
      if (seen.has(page.id)) {
        continue;
      }
      seen.add(page.id);
      ordered.push(page);
      visit(page.id);
    }
  }

  visit(null);
  for (const page of pages) {
    if (!seen.has(page.id)) {
      seen.add(page.id);
      ordered.push(page);
    }
  }

  return ordered;
}

function spaceKeyFor(space: ConfluenceSpace): string | null {
  const key = normalizeProjectKey(space.key);
  return projectKeyError(key) ? null : key;
}

export async function executeConfluenceImport(
  db: Database,
  input: ConfluenceImportInput,
): Promise<ConfluenceImportResult> {
  const run = await db.transaction((tx) =>
    createImportRun(tx, {
      source: "confluence_cloud",
      dryRun: false,
      config: { baseUrl: input.baseUrl, spaceKeys: input.spaceKeys ?? [] },
      startedBy: input.ownerId,
    }),
  );

  let secretSaved = false;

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
    secretSaved = true;
  }

  await db.transaction((tx) =>
    updateImportRun(tx, { runId: run.id, status: "running", startedAt: new Date() }),
  );
  await publish(db, {
    runId: run.id,
    status: "running",
    phase: "mapping",
    processed: 0,
    total: 0,
    errors: 0,
  });

  const counters: Counters = {
    spaces: 0,
    pages: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    warnings: [],
  };

  try {
    for await (const space of input.source.spaces({ keys: input.spaceKeys })) {
      const key = spaceKeyFor(space);
      if (!key) {
        counters.warnings.push(`Skipped space ${space.key}: invalid target key`);
        continue;
      }

      let target = await getSpaceByExternalId(db, "confluence_cloud", space.id);
      let spaceOutcome: "created" | "updated" | "skipped" | null = null;

      if (!target) {
        const byKey = await getSpaceByKey(db, key);
        if (byKey?.externalId && byKey.externalId !== space.id) {
          counters.warnings.push(
            `Skipped space ${space.key}: target key ${key} belongs to another import`,
          );
          continue;
        }

        target = byKey ?? null;
        const existingTarget = target;
        if (existingTarget) {
          const updated = await db.transaction((tx) =>
            updateSpace(tx, {
              spaceId: existingTarget.id,
              name: space.name,
              description: space.description?.plain?.value ?? null,
              externalSource: "confluence_cloud",
              externalId: space.id,
              actorId: input.ownerId,
              instanceAdmin: false,
            }),
          );
          if (!updated) {
            throw new Error(`Could not update space ${space.key}`);
          }
          target = updated;
          spaceOutcome = "updated";
        } else {
          target = await db.transaction((tx) =>
            createSpace(tx, {
              key,
              name: space.name,
              description: space.description?.plain?.value ?? null,
              defaultRole: "viewer",
              creatorId: input.ownerId,
              externalSource: "confluence_cloud",
              externalId: space.id,
            }),
          );
          spaceOutcome = "created";
        }
      } else {
        spaceOutcome = "skipped";
      }

      if (!target) {
        throw new Error(`Could not map space ${space.key}`);
      }

      counters.spaces += 1;
      if (spaceOutcome) {
        counters[spaceOutcome] += 1;
        await db.transaction((tx) =>
          recordImportItem(tx, {
            runId: run.id,
            kind: "space",
            externalId: space.id,
            internalId: target.id,
            outcome: spaceOutcome,
          }),
        );
      }

      const sourcePages: ConfluencePageItem[] = [];
      for await (const page of input.source.pages({ spaceId: space.id })) {
        sourcePages.push(page);
      }
      const ordered = orderPages(sourcePages);
      const pageIds = new Map<string, string>();
      let processed = 0;

      for (const summary of ordered) {
        processed += 1;
        counters.pages += 1;

        try {
          const page = await input.source.getPage({ pageId: summary.id });
          const parentId = page.parentId ? (pageIds.get(page.parentId) ?? null) : null;
          if (page.parentId && !parentId) {
            counters.warnings.push(
              `Page ${page.title} was placed at the root because its parent was not imported`,
            );
          }

          const converted = confluenceBodyToDoc(page);
          counters.warnings.push(...converted.warnings);
          const sourceDate = sourceUpdatedAt(page);
          const existing = await getPageByExternalId(db, "confluence_cloud", page.id);

          const shouldBeDeleted = page.status === "archived" || page.status === "trashed";

          if (existing) {
            pageIds.set(page.id, existing.id);
            const unchanged =
              (sourceDate &&
                existing.externalUpdatedAt &&
                sourceDate.getTime() <= existing.externalUpdatedAt.getTime()) ||
              (!sourceDate &&
                existing.title === page.title &&
                existing.bodyText === converted.bodyText);

            if (existing.deletedAt && !shouldBeDeleted) {
              await db.transaction((tx) =>
                restorePage(tx, {
                  pageId: existing.id,
                  actorId: input.ownerId,
                  instanceAdmin: false,
                }),
              );
            }

            if (unchanged) {
              if (shouldBeDeleted && !existing.deletedAt) {
                await db.transaction((tx) =>
                  deletePage(tx, {
                    pageId: existing.id,
                    actorId: input.ownerId,
                    instanceAdmin: false,
                  }),
                );
              }
              counters.skipped += 1;
              await db.transaction((tx) =>
                recordImportItem(tx, {
                  runId: run.id,
                  kind: "page",
                  externalId: page.id,
                  internalId: existing.id,
                  outcome: "skipped",
                }),
              );
            } else {
              if (existing.deletedAt) {
                await db.transaction((tx) =>
                  restorePage(tx, {
                    pageId: existing.id,
                    actorId: input.ownerId,
                    instanceAdmin: false,
                  }),
                );
              }
              const refreshed = await getPageByExternalId(db, "confluence_cloud", page.id);
              await db.transaction((tx) =>
                updatePage(tx, {
                  pageId: existing.id,
                  version: refreshed?.version ?? existing.version + 1,
                  title: page.title,
                  body: converted.doc as unknown as Record<string, unknown>,
                  bodyText: converted.bodyText,
                  externalUpdatedAt: sourceDate,
                  externalUrl: page._links?.webui ?? null,
                  actorId: input.ownerId,
                  instanceAdmin: false,
                }),
              );
              if (shouldBeDeleted) {
                await db.transaction((tx) =>
                  deletePage(tx, {
                    pageId: existing.id,
                    actorId: input.ownerId,
                    instanceAdmin: false,
                  }),
                );
              }
              counters.updated += 1;
              await db.transaction((tx) =>
                recordImportItem(tx, {
                  runId: run.id,
                  kind: "page",
                  externalId: page.id,
                  internalId: existing.id,
                  outcome: "updated",
                }),
              );
            }
          } else {
            const created = await db.transaction((tx) =>
              createPage(tx, {
                spaceId: target.id,
                parentId,
                title: page.title,
                body: converted.doc as unknown as Record<string, unknown>,
                bodyText: converted.bodyText,
                actorId: input.ownerId,
                instanceAdmin: false,
                externalSource: "confluence_cloud",
                externalId: page.id,
                externalUrl: page._links?.webui ?? null,
                externalUpdatedAt: sourceDate,
              }),
            );
            pageIds.set(page.id, created.id);
            if (shouldBeDeleted) {
              await db.transaction((tx) =>
                deletePage(tx, {
                  pageId: created.id,
                  actorId: input.ownerId,
                  instanceAdmin: false,
                }),
              );
            }
            counters.created += 1;
            await db.transaction((tx) =>
              recordImportItem(tx, {
                runId: run.id,
                kind: "page",
                externalId: page.id,
                internalId: created.id,
                outcome: "created",
              }),
            );
          }
        } catch (error) {
          counters.failed += 1;
          const message = error instanceof Error ? error.message : "unknown error";
          counters.warnings.push(`Page ${summary.title} failed: ${message}`);
          await db.transaction((tx) =>
            recordImportItem(tx, {
              runId: run.id,
              kind: "page",
              externalId: summary.id,
              outcome: "failed",
              message,
            }),
          );
        }

        await publish(db, {
          runId: run.id,
          status: "running",
          phase: `importing ${space.key}`,
          kind: "page",
          processed,
          total: ordered.length,
          errors: counters.failed,
        });
      }

      const homeId = space.homepageId ? pageIds.get(space.homepageId) : null;
      if (homeId) {
        await db.transaction((tx) =>
          setSpaceHomePage(tx, {
            spaceId: target.id,
            pageId: homeId,
            actorId: input.ownerId,
            instanceAdmin: false,
          }),
        );
      }
    }

    const result: ConfluenceImportResult = {
      runId: run.id,
      spaces: counters.spaces,
      pages: counters.pages,
      created: counters.created,
      updated: counters.updated,
      skipped: counters.skipped,
      failed: counters.failed,
      warnings: counters.warnings,
    };

    await db.transaction(async (tx) => {
      await updateImportRun(tx, {
        runId: run.id,
        status: "succeeded",
        stats: result,
        finishedAt: new Date(),
      });
      await publishImportEvent(tx, {
        type: "import",
        runId: run.id,
        status: "succeeded",
        phase: "complete",
        processed: counters.pages,
        total: counters.pages,
        errors: counters.failed,
      });
    });
    return result;
  } catch (error) {
    await db.transaction(async (tx) => {
      await updateImportRun(tx, {
        runId: run.id,
        status: "failed",
        stats: { ...counters, error: error instanceof Error ? error.message : "unknown error" },
        finishedAt: new Date(),
      });
      await publishImportEvent(tx, {
        type: "import",
        runId: run.id,
        status: "failed",
        phase: "failed",
        processed: counters.pages,
        total: counters.pages,
        errors: counters.failed + 1,
      });
    });
    throw error;
  } finally {
    if (secretSaved) {
      await db.transaction((tx) => deleteImportSecret(tx, run.id));
    }
  }
}
