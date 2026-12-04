import {
  createAttachment,
  createImportRun,
  createPage,
  createPageComment,
  createSpace,
  deleteImportSecret,
  deletePage,
  ensurePlaceholderUser,
  getAttachmentByExternalId,
  getImportRun,
  getPageByExternalId,
  getPageCommentByExternalId,
  getSpaceByExternalId,
  getSpaceByKey,
  getUserByEmail,
  normalizeProjectKey,
  projectKeyError,
  publishImportEvent,
  recordImportItem,
  recordPageVersion,
  restorePage,
  saveImportSecret,
  setSpaceHomePage,
  updateImportRun,
  updatePage,
  updateSpace,
} from "@app/core";
import type { Database } from "@app/db";
import { type LocalStorage, sha256 } from "@app/storage";
import type {
  ConfluenceAttachment,
  ConfluenceComment,
  ConfluencePageItem,
  ConfluenceSource,
  ConfluenceSpace,
  ConfluenceVersion,
} from "./confluence";
import { confluenceBodyToDoc } from "./confluence-content";

export type ConfluenceImportInput = {
  source: ConfluenceSource;
  baseUrl: string;
  spaceKeys?: string[];
  ownerId: string;
  credentials?: { email: string; token: string } | null;
  appSecret?: string;
  includeVersionHistory?: boolean;
  storage?: LocalStorage;
  resumeRunId?: string;
  userOverrides?: Record<string, string>;
  spaceKeyMap?: Record<string, string>;
};

export type ConfluenceImportResult = {
  runId: string;
  spaces: number;
  pages: number;
  comments: number;
  versions: number;
  attachments: number;
  cancelled: boolean;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  warnings: string[];
};

type Counters = {
  spaces: number;
  pages: number;
  comments: number;
  versions: number;
  attachments: number;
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
    status: "running" | "succeeded" | "failed" | "cancelled";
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

function rewriteAttachmentReferences(
  node: Record<string, unknown>,
  attachmentIds: Map<string, string>,
): boolean {
  let changed = false;
  if (node.type === "attachment") {
    const attrs = (node.attrs ?? {}) as Record<string, unknown>;
    const filename = typeof attrs.filename === "string" ? attrs.filename : null;
    const localId = filename ? attachmentIds.get(filename) : null;
    if (localId && attrs.id !== localId) {
      node.attrs = { ...attrs, id: localId };
      changed = true;
    }
  }

  const content = Array.isArray(node.content) ? node.content : [];
  for (const child of content) {
    if (child && typeof child === "object") {
      changed =
        rewriteAttachmentReferences(child as Record<string, unknown>, attachmentIds) || changed;
    }
  }

  return changed;
}

function orderComments<T extends { id: string; parentCommentId?: string | null }>(
  comments: T[],
): T[] {
  const byParent = new Map<string | null, T[]>();
  for (const comment of comments) {
    const key = comment.parentCommentId ?? null;
    const group = byParent.get(key) ?? [];
    group.push(comment);
    byParent.set(key, group);
  }

  const ordered: T[] = [];
  const seen = new Set<string>();
  const visit = (parentId: string | null) => {
    for (const comment of byParent.get(parentId) ?? []) {
      if (seen.has(comment.id)) {
        continue;
      }
      seen.add(comment.id);
      ordered.push(comment);
      visit(comment.id);
    }
  };

  visit(null);
  for (const comment of comments) {
    if (!seen.has(comment.id)) {
      seen.add(comment.id);
      ordered.push(comment);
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
  const run = input.resumeRunId
    ? await getImportRun(db, input.resumeRunId)
    : await db.transaction((tx) =>
        createImportRun(tx, {
          source: "confluence_cloud",
          dryRun: false,
          config: {
            baseUrl: input.baseUrl,
            spaceKeys: input.spaceKeys ?? [],
            userOverrides: input.userOverrides ?? {},
          },
          startedBy: input.ownerId,
        }),
      );

  if (!run) {
    throw new Error("Import run not found");
  }
  if (input.resumeRunId && run.status !== "failed" && run.status !== "cancelled") {
    throw new Error("Only failed or cancelled runs can be resumed");
  }
  if (input.resumeRunId && run.dryRun) {
    throw new Error("Dry runs cannot be resumed as a commit");
  }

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
    updateImportRun(tx, {
      runId: run.id,
      status: "running",
      startedAt: run.startedAt ?? new Date(),
      finishedAt: null,
    }),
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
    comments: 0,
    versions: 0,
    attachments: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    warnings: [],
  };

  const resolveAuthor = async (externalId: string, name?: string | null) => {
    const overrideEmail = input.userOverrides?.[externalId];
    if (overrideEmail) {
      const user = await getUserByEmail(db, overrideEmail);
      if (user && !user.isPlaceholder && user.status === "active") {
        return user;
      }
    }

    return db.transaction((tx) =>
      ensurePlaceholderUser(tx, {
        source: "confluence",
        externalId,
        name: name ?? externalId,
      }),
    );
  };

  let cancelled = false;
  const checkCancelled = async () => {
    const current = await getImportRun(db, run.id);
    if (current?.status === "cancelled") {
      cancelled = true;
      return true;
    }
    return false;
  };

  try {
    spaces: for await (const space of input.source.spaces({ keys: input.spaceKeys })) {
      if (await checkCancelled()) {
        break;
      }
      const mappedKey = input.spaceKeyMap?.[space.key] ?? space.key;
      const key = spaceKeyFor({ ...space, key: mappedKey });
      if (!key) {
        counters.warnings.push(`Skipped space ${space.key}: invalid target key`);
        continue;
      }

      let target = await getSpaceByExternalId(db, "confluence_cloud", space.id);
      let spaceOutcome: "created" | "updated" | "skipped" | null = null;

      if (!target) {
        const byKey = await getSpaceByKey(db, key);
        if (byKey) {
          counters.warnings.push(
            `Skipped space ${space.key}: target key ${key} already belongs to another space`,
          );
          continue;
        }

        target = await db.transaction((tx) =>
          createSpace(tx, {
            key,
            name: space.name,
            description: space.description?.plain?.value ?? null,
            defaultRole: null,
            creatorId: input.ownerId,
            externalSource: "confluence_cloud",
            externalId: space.id,
          }),
        );
        spaceOutcome = "created";
      } else {
        const existingSpace = target;
        const description = space.description?.plain?.value ?? null;
        if (
          existingSpace.name !== space.name ||
          (existingSpace.description ?? null) !== description
        ) {
          const updated = await db.transaction((tx) =>
            updateSpace(tx, {
              spaceId: existingSpace.id,
              name: space.name,
              description,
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
          spaceOutcome = "skipped";
        }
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
        if (await checkCancelled()) {
          break spaces;
        }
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
          const pageLabels: string[] = [];
          if (input.source.labels) {
            try {
              for await (const label of input.source.labels({ pageId: page.id })) {
                if (label.name) pageLabels.push(label.name);
              }
            } catch (e) {
              const msg = e instanceof Error ? e.message : "unknown";
              counters.warnings.push(`Labels fetch failed for ${page.id}: ${msg}`);
            }
          }
          const labels = [...new Set(pageLabels)].slice(0, 50);

          if (existing) {
            pageIds.set(page.id, existing.id);
            const existingTags = existing.tags ?? [];
            const tagsChanged =
              labels.length !== existingTags.length ||
              labels.some((label) => !existingTags.includes(label));
            const unchanged =
              !tagsChanged &&
              ((sourceDate &&
                existing.externalUpdatedAt &&
                sourceDate.getTime() <= existing.externalUpdatedAt.getTime()) ||
                (!sourceDate &&
                  existing.title === page.title &&
                  existing.bodyText === converted.bodyText));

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
                  tags: labels,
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
                tags: labels,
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

          const internalPageId = pageIds.get(page.id);
          if (internalPageId && input.includeVersionHistory !== false) {
            const sourceVersions: ConfluenceVersion[] = [];
            for await (const version of input.source.versions({ pageId: page.id })) {
              sourceVersions.push(version);
            }

            const recent = sourceVersions
              .sort((left, right) => right.number - left.number)
              .slice(0, 50);

            for (const version of recent) {
              try {
                const full = await input.source.getVersion({
                  pageId: page.id,
                  version: version.number,
                });
                const convertedVersion = confluenceBodyToDoc(full);
                const author = full.authorId ? await resolveAuthor(full.authorId) : null;
                const createdAt = full.createdAt ? new Date(full.createdAt) : undefined;
                const created = await db.transaction((tx) =>
                  recordPageVersion(tx, {
                    pageId: internalPageId,
                    version: full.number,
                    title: page.title,
                    body: convertedVersion.doc as unknown as Record<string, unknown>,
                    authorId: author?.id ?? null,
                    createdAt:
                      createdAt && !Number.isNaN(createdAt.getTime()) ? createdAt : undefined,
                  }),
                );
                counters.versions += 1;
                if (created) {
                  counters.created += 1;
                } else {
                  counters.skipped += 1;
                }
                await db.transaction((tx) =>
                  recordImportItem(tx, {
                    runId: run.id,
                    kind: "page_version",
                    externalId: `${page.id}:${full.number}`,
                    internalId: created?.id ?? null,
                    outcome: created ? "created" : "skipped",
                  }),
                );
              } catch (error) {
                counters.failed += 1;
                const message = error instanceof Error ? error.message : "unknown error";
                counters.warnings.push(`Version ${page.id}@${version.number} failed: ${message}`);
              }
            }
          }

          if (internalPageId && input.storage) {
            const attachmentIds = new Map<string, string>();
            const sourceAttachments: ConfluenceAttachment[] = [];
            for await (const attachment of input.source.attachments({ pageId: page.id })) {
              sourceAttachments.push(attachment);
            }

            for (const attachment of sourceAttachments) {
              try {
                const existing = await getAttachmentByExternalId(
                  db,
                  "confluence_cloud",
                  attachment.id,
                );
                if (existing) {
                  attachmentIds.set(attachment.title, existing.id);
                  counters.attachments += 1;
                  counters.skipped += 1;
                  await db.transaction((tx) =>
                    recordImportItem(tx, {
                      runId: run.id,
                      kind: "attachment",
                      externalId: attachment.id,
                      internalId: existing.id,
                      outcome: "skipped",
                    }),
                  );
                  continue;
                }

                const downloaded = await input.source.downloadAttachment({ attachment });
                const storageKey = await input.storage.store(downloaded.bytes);
                try {
                  const mime =
                    downloaded.contentType.split(";")[0]?.trim() ||
                    attachment.mediaType ||
                    "application/octet-stream";
                  const createdAttachment = await db.transaction((tx) =>
                    createAttachment(tx, {
                      pageId: internalPageId,
                      uploaderId: input.ownerId,
                      filename: attachment.title,
                      mime,
                      size: downloaded.bytes.byteLength,
                      storageKey,
                      sha256: sha256(downloaded.bytes),
                      externalSource: "confluence_cloud",
                      externalId: attachment.id,
                    }),
                  );
                  attachmentIds.set(attachment.title, createdAttachment.id);
                  counters.attachments += 1;
                  counters.created += 1;
                  await db.transaction((tx) =>
                    recordImportItem(tx, {
                      runId: run.id,
                      kind: "attachment",
                      externalId: attachment.id,
                      internalId: createdAttachment.id,
                      outcome: "created",
                    }),
                  );
                } catch (error) {
                  await input.storage.delete(storageKey).catch(() => undefined);
                  throw error;
                }
              } catch (error) {
                counters.failed += 1;
                const message = error instanceof Error ? error.message : "unknown error";
                counters.warnings.push(`Attachment ${attachment.title} failed: ${message}`);
                await db.transaction((tx) =>
                  recordImportItem(tx, {
                    runId: run.id,
                    kind: "attachment",
                    externalId: attachment.id,
                    outcome: "failed",
                    message,
                  }),
                );
              }
            }

            if (!shouldBeDeleted && attachmentIds.size > 0) {
              const currentPage = await getPageByExternalId(db, "confluence_cloud", page.id);
              if (currentPage && !currentPage.deletedAt) {
                const rewritten = structuredClone(currentPage.body) as Record<string, unknown>;
                if (rewriteAttachmentReferences(rewritten, attachmentIds)) {
                  await db.transaction((tx) =>
                    updatePage(tx, {
                      pageId: currentPage.id,
                      version: currentPage.version,
                      title: currentPage.title,
                      body: rewritten,
                      bodyText: currentPage.bodyText,
                      externalUpdatedAt: currentPage.externalUpdatedAt,
                      externalUrl: currentPage.externalUrl,
                      actorId: input.ownerId,
                      instanceAdmin: false,
                    }),
                  );
                }
              }
            }
          }

          if (internalPageId && !shouldBeDeleted) {
            const sourceComments: ConfluenceComment[] = [];
            for await (const comment of input.source.comments({ pageId: page.id })) {
              sourceComments.push(comment);
            }

            const commentIds = new Map<string, string>();
            for (const comment of orderComments(sourceComments)) {
              try {
                const existingComment = await getPageCommentByExternalId(
                  db,
                  "confluence_cloud",
                  comment.id,
                );
                if (existingComment) {
                  commentIds.set(comment.id, existingComment.id);
                  counters.comments += 1;
                  counters.skipped += 1;
                  await db.transaction((tx) =>
                    recordImportItem(tx, {
                      runId: run.id,
                      kind: "comment",
                      externalId: comment.id,
                      internalId: existingComment.id,
                      outcome: "skipped",
                    }),
                  );
                  continue;
                }

                const parentId = comment.parentCommentId
                  ? (commentIds.get(comment.parentCommentId) ?? null)
                  : null;
                if (comment.parentCommentId && !parentId) {
                  counters.warnings.push(
                    `Comment ${comment.id} was imported at page level because its parent was not imported`,
                  );
                }

                const author = comment.authorId ? await resolveAuthor(comment.authorId) : null;
                const convertedComment = confluenceBodyToDoc(comment);
                counters.warnings.push(...convertedComment.warnings);
                const createdAt = comment.createdAt ? new Date(comment.createdAt) : undefined;
                const createdComment = await db.transaction((tx) =>
                  createPageComment(tx, {
                    pageId: internalPageId,
                    parentCommentId: parentId,
                    authorId: author?.id ?? null,
                    body: convertedComment.doc as unknown as Record<string, unknown>,
                    bodyText: convertedComment.bodyText,
                    externalSource: "confluence_cloud",
                    externalId: comment.id,
                    createdAt:
                      createdAt && !Number.isNaN(createdAt.getTime()) ? createdAt : undefined,
                    actorId: input.ownerId,
                    instanceAdmin: false,
                  }),
                );
                commentIds.set(comment.id, createdComment.id);
                counters.comments += 1;
                counters.created += 1;
                await db.transaction((tx) =>
                  recordImportItem(tx, {
                    runId: run.id,
                    kind: "comment",
                    externalId: comment.id,
                    internalId: createdComment.id,
                    outcome: "created",
                  }),
                );
              } catch (error) {
                counters.failed += 1;
                const message = error instanceof Error ? error.message : "unknown error";
                counters.warnings.push(`Comment ${comment.id} failed: ${message}`);
                await db.transaction((tx) =>
                  recordImportItem(tx, {
                    runId: run.id,
                    kind: "comment",
                    externalId: comment.id,
                    outcome: "failed",
                    message,
                  }),
                );
              }
            }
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
      comments: counters.comments,
      versions: counters.versions,
      attachments: counters.attachments,
      cancelled,
      created: counters.created,
      updated: counters.updated,
      skipped: counters.skipped,
      failed: counters.failed,
      warnings: counters.warnings,
    };

    if (cancelled) {
      await db.transaction(async (tx) => {
        await updateImportRun(tx, {
          runId: run.id,
          status: "cancelled",
          stats: result,
          finishedAt: new Date(),
        });
        await publishImportEvent(tx, {
          type: "import",
          runId: run.id,
          status: "cancelled",
          phase: "cancelled",
          processed: counters.pages,
          total: counters.pages,
          errors: counters.failed,
        });
      });
      return result;
    }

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
