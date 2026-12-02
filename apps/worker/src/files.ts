import type { Dirent } from "node:fs";
import { readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import type { Env } from "@app/config";
import { attachments, type Database } from "@app/db";

async function listStoredKeys(root: string): Promise<string[]> {
  const keys: string[] = [];

  async function walk(directory: string) {
    let entries: Dirent[] = [];
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(absolute);
      } else if (entry.isFile()) {
        keys.push(path.relative(root, absolute).split(path.sep).join("/"));
      }
    }
  }

  await walk(root);
  return keys;
}

/**
 * Removes files under the local storage root that have no attachment row and are older than the
 * cutoff. Uploads write the file before the row, so this is the recovery path for a failed insert;
 * referenced attachments and the attachment-panel files are never touched.
 */
export async function purgeOrphanFiles(
  db: Database,
  env: Env,
  now = new Date(),
  hours = 24,
): Promise<number> {
  if (env.STORAGE_DRIVER !== "local") {
    console.warn("[files] orphan cleanup is local-driver only; skipping");
    return 0;
  }

  const root = path.resolve(env.STORAGE_LOCAL_PATH);
  const referenced = new Set(
    (await db.select({ storageKey: attachments.storageKey }).from(attachments)).map(
      (row) => row.storageKey,
    ),
  );
  const cutoff = now.getTime() - Math.max(1, hours) * 3_600_000;
  let removed = 0;

  for (const key of await listStoredKeys(root)) {
    if (referenced.has(key)) {
      continue;
    }

    const absolute = path.join(root, key);
    if (!absolute.startsWith(`${root}${path.sep}`)) {
      continue;
    }

    try {
      const info = await stat(absolute);
      if (info.mtimeMs >= cutoff) {
        continue;
      }
      await rm(absolute, { force: true });
      removed += 1;
    } catch {
      // A file removed by another process is already clean.
    }
  }

  return removed;
}
