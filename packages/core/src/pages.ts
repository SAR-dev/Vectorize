import {
  type Database,
  entityLinks,
  memberships,
  type Page,
  type PageVersion,
  pages,
  pageVersions,
  spaces,
  users,
} from "@app/db";
import { docFromText, type JSONContent, toMarkdown, toPlainText, validateDoc } from "@app/editor";
import { and, asc, eq, inArray, isNotNull, isNull, ne, or } from "drizzle-orm";
import { assertCan } from "./authz";
import { syncEntityLinks } from "./entity-links";
import { AppError } from "./errors";
import { newId } from "./ids";
import {
  ensurePageWatcher,
  isWatchingPage,
  notifyPageWatchers,
  removePageWatcher,
} from "./notifications";
import { generateKeyBetween } from "./rank";
import { tokenizeForSearch } from "./search/tokenize";
import { resolveSpaceContext, type SpaceContext } from "./spaces";
import type { Transaction } from "./transaction";

type ReadExecutor = Pick<Database, "select">;

type ResourceAction =
  | "view"
  | "create_content"
  | "edit_content"
  | "move_content"
  | "delete_content"
  | "restore";

async function requirePageAccess(
  executor: ReadExecutor,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
  action: ResourceAction,
): Promise<{ page: Page; spaceId: string; access: SpaceContext }> {
  const [page] = await executor
    .select()
    .from(pages)
    .where(and(eq(pages.id, input.pageId), isNull(pages.deletedAt)))
    .limit(1);

  if (!page) {
    throw new AppError("NOT_FOUND", "Page not found");
  }

  const space = await resolveSpaceContext(executor, {
    spaceId: page.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!space) {
    throw new AppError("NOT_FOUND", "Space not found");
  }

  assertCan(space.access, action);
  return { page, spaceId: page.spaceId, access: space };
}

async function requireSpaceAccess(
  executor: ReadExecutor,
  input: { spaceId: string; actorId: string; instanceAdmin: boolean },
  action: ResourceAction,
) {
  const space = await resolveSpaceContext(executor, {
    spaceId: input.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!space) {
    throw new AppError("NOT_FOUND", "Space not found");
  }

  assertCan(space.access, action);
  return space;
}

async function siblingPages(
  executor: ReadExecutor,
  spaceId: string,
  parentId: string | null,
  excludeId?: string,
) {
  const conditions = [
    eq(pages.spaceId, spaceId),
    isNull(pages.deletedAt),
    parentId === null ? isNull(pages.parentId) : eq(pages.parentId, parentId),
  ];

  if (excludeId) {
    conditions.push(ne(pages.id, excludeId));
  }

  return executor
    .select({ id: pages.id, rank: pages.rank })
    .from(pages)
    .where(and(...conditions))
    .orderBy(asc(pages.rank));
}

function normalizeTitle(title: string): string {
  const value = title.trim();
  if (!value) {
    throw new AppError("BAD_REQUEST", "Page title is required", { reason: "TITLE_REQUIRED" });
  }
  if (value.length > 200) {
    throw new AppError("BAD_REQUEST", "Page title is too long", { reason: "TITLE_TOO_LONG" });
  }
  return value;
}

export async function listPages(
  db: Database,
  input: { spaceId: string; actorId: string; instanceAdmin: boolean },
) {
  await requireSpaceAccess(db, input, "view");

  return db
    .select({
      id: pages.id,
      spaceId: pages.spaceId,
      parentId: pages.parentId,
      title: pages.title,
      rank: pages.rank,
      version: pages.version,
      isTemplate: pages.isTemplate,
      updatedAt: pages.updatedAt,
    })
    .from(pages)
    .where(and(eq(pages.spaceId, input.spaceId), isNull(pages.deletedAt)))
    .orderBy(asc(pages.rank));
}

export async function getPage(
  db: Database,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  const { page, access } = await requirePageAccess(db, input, "view");
  return { page, access };
}

/** Display name of the user who last edited a page, or null if the user no longer exists. */
export async function pageAuthorName(db: ReadExecutor, userId: string): Promise<string | null> {
  const [row] = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return row?.name ?? null;
}

export async function getPageByExternalId(
  db: Database,
  source: string,
  externalId: string,
): Promise<Page | null> {
  const [page] = await db
    .select()
    .from(pages)
    .where(and(eq(pages.externalSource, source), eq(pages.externalId, externalId)))
    .limit(1);

  return page ?? null;
}

export async function createPage(
  tx: Transaction,
  input: {
    spaceId: string;
    parentId?: string | null;
    title: string;
    body?: Record<string, unknown> | null;
    bodyText?: string;
    actorId: string;
    instanceAdmin: boolean;
    isTemplate?: boolean;
    tags?: string[];
    externalSource?: string | null;
    externalId?: string | null;
    externalUrl?: string | null;
    externalUpdatedAt?: Date | null;
  },
) {
  await requireSpaceAccess(tx, input, "create_content");
  const title = normalizeTitle(input.title);

  if (input.parentId) {
    const [parent] = await tx
      .select({ spaceId: pages.spaceId })
      .from(pages)
      .where(and(eq(pages.id, input.parentId), isNull(pages.deletedAt)))
      .limit(1);

    if (!parent || parent.spaceId !== input.spaceId) {
      throw new AppError("BAD_REQUEST", "Parent page not found in this space");
    }
  }

  if (input.body) {
    validateDoc(input.body);
  }

  const siblings = await siblingPages(tx, input.spaceId, input.parentId ?? null);
  const rank = generateKeyBetween(siblings.at(-1)?.rank ?? null, null);
  const body: JSONContent = input.body
    ? (input.body as JSONContent)
    : docFromText(input.bodyText ?? "");
  const bodyText = input.bodyText ?? toPlainText(body);
  const id = newId();

  const [created] = await tx
    .insert(pages)
    .values({
      id,
      spaceId: input.spaceId,
      parentId: input.parentId ?? null,
      title,
      body,
      bodyText,
      searchTitle: tokenizeForSearch(title),
      searchBody: tokenizeForSearch(bodyText),
      rank,
      createdBy: input.actorId,
      updatedBy: input.actorId,
      isTemplate: input.isTemplate ?? false,
      tags: input.tags ?? [],
      externalSource: input.externalSource ?? null,
      externalId: input.externalId ?? null,
      externalUrl: input.externalUrl ?? null,
      externalUpdatedAt: input.externalUpdatedAt ?? null,
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the page");
  }

  await ensurePageWatcher(tx, id, input.actorId);
  await syncEntityLinks(tx, { sourceType: "page", sourceId: id, doc: body as JSONContent });
  return created;
}

export async function updatePage(
  tx: Transaction,
  input: {
    pageId: string;
    version: number;
    title?: string;
    body?: Record<string, unknown> | null;
    bodyText?: string;
    tags?: string[];
    externalSource?: string | null;
    externalId?: string | null;
    externalUrl?: string | null;
    externalUpdatedAt?: Date | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const { page } = await requirePageAccess(tx, input, "edit_content");

  if (input.body) {
    validateDoc(input.body);
  }

  const title = input.title !== undefined ? normalizeTitle(input.title) : page.title;
  const body = (input.body ?? page.body) as JSONContent;
  const bodyText = input.bodyText ?? (input.body ? toPlainText(body) : page.bodyText);

  const [updated] = await tx
    .update(pages)
    .set({
      title,
      body,
      bodyText,
      searchTitle: tokenizeForSearch(title),
      searchBody: tokenizeForSearch(bodyText),
      ...(input.tags !== undefined ? { tags: input.tags } : {}),
      ...(input.externalSource !== undefined ? { externalSource: input.externalSource } : {}),
      ...(input.externalId !== undefined ? { externalId: input.externalId } : {}),
      ...(input.externalUrl !== undefined ? { externalUrl: input.externalUrl } : {}),
      ...(input.externalUpdatedAt !== undefined
        ? { externalUpdatedAt: input.externalUpdatedAt }
        : {}),
      version: page.version + 1,
      updatedBy: input.actorId,
      updatedAt: new Date(),
    })
    .where(and(eq(pages.id, page.id), eq(pages.version, input.version)))
    .returning();

  if (!updated) {
    throw new AppError("CONFLICT", "Someone else changed this page", {
      reason: "VERSION_CONFLICT",
    });
  }

  await syncEntityLinks(tx, {
    sourceType: "page",
    sourceId: page.id,
    doc: body as JSONContent,
  });
  return updated;
}

async function assertNoPageCycle(
  tx: Transaction,
  pageId: string,
  parentId: string | null,
): Promise<void> {
  let current = parentId;
  const seen = new Set<string>();

  while (current) {
    if (current === pageId) {
      throw new AppError("BAD_REQUEST", "A page cannot be its own ancestor", {
        reason: "PAGE_CYCLE",
      });
    }
    if (seen.has(current)) {
      throw new AppError("BAD_REQUEST", "The page tree has a cycle", { reason: "PAGE_CYCLE" });
    }
    seen.add(current);
    const [row] = await tx
      .select({ parentId: pages.parentId })
      .from(pages)
      .where(eq(pages.id, current))
      .limit(1);
    current = row?.parentId ?? null;
  }
}

export async function movePage(
  tx: Transaction,
  input: {
    pageId: string;
    parentId: string | null;
    spaceId?: string;
    prevPageId?: string | null;
    nextPageId?: string | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const { page, spaceId: sourceSpaceId } = await requirePageAccess(tx, input, "move_content");
  const targetSpaceId = input.spaceId ?? sourceSpaceId;

  if (targetSpaceId !== sourceSpaceId) {
    await requireSpaceAccess(
      tx,
      {
        spaceId: targetSpaceId,
        actorId: input.actorId,
        instanceAdmin: input.instanceAdmin,
      },
      "create_content",
    );
  }

  if (input.parentId) {
    const [parent] = await tx
      .select({ spaceId: pages.spaceId })
      .from(pages)
      .where(and(eq(pages.id, input.parentId), isNull(pages.deletedAt)))
      .limit(1);

    if (!parent || parent.spaceId !== targetSpaceId) {
      throw new AppError("BAD_REQUEST", "Parent page not found in this space");
    }
  }

  await assertNoPageCycle(tx, page.id, input.parentId);

  const prev = input.prevPageId
    ? (
        await tx
          .select({ rank: pages.rank })
          .from(pages)
          .where(eq(pages.id, input.prevPageId))
          .limit(1)
      )[0]?.rank
    : null;
  const next = input.nextPageId
    ? (
        await tx
          .select({ rank: pages.rank })
          .from(pages)
          .where(eq(pages.id, input.nextPageId))
          .limit(1)
      )[0]?.rank
    : null;

  const rank =
    prev === null && next === null
      ? generateKeyBetween(
          (await siblingPages(tx, targetSpaceId, input.parentId)).at(-1)?.rank ?? null,
          null,
        )
      : generateKeyBetween(prev ?? null, next ?? null);

  const [updated] = await tx
    .update(pages)
    .set({
      spaceId: targetSpaceId,
      parentId: input.parentId,
      rank,
      updatedBy: input.actorId,
      updatedAt: new Date(),
    })
    .where(eq(pages.id, page.id))
    .returning();

  if (targetSpaceId !== sourceSpaceId) {
    const ids = await descendantIds(tx, sourceSpaceId, page.id);
    await tx
      .update(pages)
      .set({ spaceId: targetSpaceId, updatedBy: input.actorId, updatedAt: new Date() })
      .where(inArray(pages.id, ids.slice(1)));
  }

  return updated;
}

async function descendantIds(tx: Transaction, spaceId: string, pageId: string): Promise<string[]> {
  const rows = await tx
    .select({ id: pages.id, parentId: pages.parentId })
    .from(pages)
    .where(and(eq(pages.spaceId, spaceId), isNull(pages.deletedAt)));

  const children = new Map<string, string[]>();
  for (const row of rows) {
    if (row.parentId) {
      const list = children.get(row.parentId) ?? [];
      list.push(row.id);
      children.set(row.parentId, list);
    }
  }

  const result: string[] = [];
  const queue = [pageId];
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) continue;
    result.push(id);
    queue.push(...(children.get(id) ?? []));
  }
  return result;
}

async function descendantIdsIncludingDeleted(
  tx: Transaction,
  spaceId: string,
  pageId: string,
): Promise<string[]> {
  const rows = await tx
    .select({ id: pages.id, parentId: pages.parentId })
    .from(pages)
    .where(eq(pages.spaceId, spaceId));

  const children = new Map<string, string[]>();
  for (const row of rows) {
    if (row.parentId) {
      const list = children.get(row.parentId) ?? [];
      list.push(row.id);
      children.set(row.parentId, list);
    }
  }

  const result: string[] = [];
  const queue = [pageId];
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) continue;
    result.push(id);
    queue.push(...(children.get(id) ?? []));
  }
  return result;
}

export async function deletePage(
  tx: Transaction,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  const { page } = await requirePageAccess(tx, input, "delete_content");
  const ids = await descendantIds(tx, page.spaceId, page.id);
  const now = new Date();

  await tx
    .update(pages)
    .set({ deletedAt: now, updatedAt: now, updatedBy: input.actorId })
    .where(inArray(pages.id, ids));
}

export async function restorePage(
  tx: Transaction,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  const [page] = await tx.select().from(pages).where(eq(pages.id, input.pageId)).limit(1);

  if (!page?.deletedAt) {
    throw new AppError("NOT_FOUND", "Deleted page not found");
  }

  const space = await resolveSpaceContext(tx, {
    spaceId: page.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!space) {
    throw new AppError("NOT_FOUND", "Space not found");
  }

  assertCan(space.access, "restore");

  const rows = await tx
    .select({ id: pages.id, parentId: pages.parentId })
    .from(pages)
    .where(eq(pages.spaceId, page.spaceId));

  const children = new Map<string, string[]>();
  for (const row of rows) {
    if (row.parentId) {
      const list = children.get(row.parentId) ?? [];
      list.push(row.id);
      children.set(row.parentId, list);
    }
  }

  const ids = [page.id];
  const queue = [page.id];
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) continue;
    const next = children.get(id) ?? [];
    ids.push(...next);
    queue.push(...next);
  }

  const rowsToRestore = await tx
    .select({ id: pages.id })
    .from(pages)
    .where(and(inArray(pages.id, ids), isNotNull(pages.deletedAt)));

  if (rowsToRestore.length > 0) {
    await tx
      .update(pages)
      .set({ deletedAt: null, updatedAt: new Date(), updatedBy: input.actorId })
      .where(
        inArray(
          pages.id,
          rowsToRestore.map((row) => row.id),
        ),
      );
  }

  return page;
}

export async function listDeletedPages(
  db: Database,
  input: { spaceId: string; actorId: string; instanceAdmin: boolean },
) {
  await requireSpaceAccess(db, input, "restore");

  return db
    .select({
      id: pages.id,
      spaceId: pages.spaceId,
      parentId: pages.parentId,
      title: pages.title,
      rank: pages.rank,
      deletedAt: pages.deletedAt,
      updatedAt: pages.updatedAt,
    })
    .from(pages)
    .where(and(eq(pages.spaceId, input.spaceId), isNotNull(pages.deletedAt)))
    .orderBy(asc(pages.rank));
}

export async function permanentlyDeletePage(
  tx: Transaction,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  const [page] = await tx.select().from(pages).where(eq(pages.id, input.pageId)).limit(1);

  if (!page?.deletedAt) {
    throw new AppError("NOT_FOUND", "Deleted page not found");
  }

  const space = await resolveSpaceContext(tx, {
    spaceId: page.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!space) {
    throw new AppError("NOT_FOUND", "Space not found");
  }

  assertCan(space.access, "permanent_delete");

  const ids = await descendantIdsIncludingDeleted(tx, page.spaceId, page.id);
  await tx.delete(pages).where(inArray(pages.id, ids));
}

export async function recordPageVersion(
  tx: Transaction,
  input: {
    pageId: string;
    version: number;
    title: string;
    body: Record<string, unknown>;
    authorId?: string | null;
    createdAt?: Date;
  },
) {
  const [created] = await tx
    .insert(pageVersions)
    .values({
      id: newId(),
      pageId: input.pageId,
      version: input.version,
      title: input.title,
      body: input.body,
      authorId: input.authorId ?? null,
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    })
    .onConflictDoNothing()
    .returning();

  return created ?? null;
}

export async function snapshotPage(
  tx: Transaction,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  const { page } = await requirePageAccess(tx, input, "edit_content");
  const [created] = await tx
    .insert(pageVersions)
    .values({
      id: newId(),
      pageId: page.id,
      version: page.version,
      title: page.title,
      body: page.body,
      authorId: input.actorId,
    })
    .onConflictDoNothing()
    .returning();

  if (created) {
    await notifyPageWatchers(tx, {
      pageId: page.id,
      actorId: input.actorId,
      type: "page.edited",
      payload: { pageId: page.id, title: page.title },
    });
  }

  return created ?? null;
}

export async function watchPage(
  tx: Transaction,
  input: {
    pageId: string;
    watching: boolean;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  await requirePageAccess(tx, input, "view");

  if (input.watching) {
    await ensurePageWatcher(tx, input.pageId, input.actorId);
  } else {
    await removePageWatcher(tx, input.pageId, input.actorId);
  }

  return { watching: input.watching };
}

export async function pageWatchState(
  db: Database,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  await requirePageAccess(db, input, "view");
  return { watching: await isWatchingPage(db, input.pageId, input.actorId) };
}

export async function listPageVersions(
  db: Database,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
): Promise<PageVersion[]> {
  await requirePageAccess(db, input, "view");
  return db
    .select()
    .from(pageVersions)
    .where(eq(pageVersions.pageId, input.pageId))
    .orderBy(asc(pageVersions.version));
}

export async function restorePageVersion(
  tx: Transaction,
  input: { pageId: string; version: number; actorId: string; instanceAdmin: boolean },
) {
  const { page } = await requirePageAccess(tx, input, "edit_content");
  const [version] = await tx
    .select()
    .from(pageVersions)
    .where(and(eq(pageVersions.pageId, page.id), eq(pageVersions.version, input.version)))
    .limit(1);

  if (!version) {
    throw new AppError("NOT_FOUND", "Page version not found");
  }

  await tx
    .insert(pageVersions)
    .values({
      id: newId(),
      pageId: page.id,
      version: page.version,
      title: page.title,
      body: page.body,
      authorId: input.actorId,
    })
    .onConflictDoNothing();

  const [updated] = await tx
    .update(pages)
    .set({
      title: version.title,
      body: version.body,
      bodyText: toPlainText(version.body as JSONContent),
      searchTitle: tokenizeForSearch(version.title),
      searchBody: tokenizeForSearch(toPlainText(version.body as JSONContent)),
      version: page.version + 1,
      updatedBy: input.actorId,
      updatedAt: new Date(),
    })
    .where(eq(pages.id, page.id))
    .returning();

  if (!updated) {
    throw new AppError("INTERNAL", "Could not restore the page version");
  }

  await syncEntityLinks(tx, {
    sourceType: "page",
    sourceId: page.id,
    doc: version.body as JSONContent,
  });

  return updated;
}

export async function listSpaceExportPages(
  db: Database,
  input: { spaceId: string; actorId: string; instanceAdmin: boolean },
) {
  await requireSpaceAccess(db, input, "view");

  return db
    .select({
      id: pages.id,
      parentId: pages.parentId,
      title: pages.title,
      body: pages.body,
      rank: pages.rank,
      updatedAt: pages.updatedAt,
    })
    .from(pages)
    .where(and(eq(pages.spaceId, input.spaceId), isNull(pages.deletedAt)))
    .orderBy(asc(pages.rank));
}

export async function listPageBacklinks(
  db: Database,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  await requirePageAccess(db, input, "view");

  const visibility = input.instanceAdmin
    ? undefined
    : or(isNotNull(memberships.id), isNotNull(spaces.defaultRole));

  return db
    .select({
      id: pages.id,
      title: pages.title,
      spaceKey: spaces.key,
      spaceName: spaces.name,
    })
    .from(entityLinks)
    .innerJoin(pages, and(eq(pages.id, entityLinks.sourceId), eq(entityLinks.sourceType, "page")))
    .innerJoin(spaces, eq(spaces.id, pages.spaceId))
    .leftJoin(
      memberships,
      and(
        eq(memberships.resourceType, "space"),
        eq(memberships.resourceId, spaces.id),
        eq(memberships.userId, input.actorId),
      ),
    )
    .where(
      and(
        eq(entityLinks.targetType, "page"),
        eq(entityLinks.targetId, input.pageId),
        isNull(pages.deletedAt),
        visibility,
      ),
    )
    .limit(50);
}

export async function exportPageMarkdown(
  db: Database,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
): Promise<string> {
  const { page } = await requirePageAccess(db, input, "view");
  return toMarkdown(page.body as JSONContent);
}
