import { entityLinks } from "@app/db";
import { extractReferences, type JSONContent } from "@app/editor";
import { and, eq } from "drizzle-orm";
import type { Transaction } from "./transaction";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const targetTypes = {
  mention: "user",
  issue: "issue",
  page: "page",
} as const;

export async function syncEntityLinks(
  tx: Transaction,
  input: {
    sourceType: "issue" | "page" | "comment";
    sourceId: string;
    doc: JSONContent | null | undefined;
  },
): Promise<void> {
  await tx
    .delete(entityLinks)
    .where(
      and(eq(entityLinks.sourceType, input.sourceType), eq(entityLinks.sourceId, input.sourceId)),
    );

  const references = extractReferences(input.doc);
  if (references.length === 0) {
    return;
  }

  const unique = new Map(
    references
      .filter((reference) => UUID_PATTERN.test(reference.id))
      .map((reference) => [`${reference.type}:${reference.id}`, reference]),
  );

  if (unique.size === 0) {
    return;
  }

  await tx.insert(entityLinks).values(
    [...unique.values()].map((reference) => ({
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      targetType: targetTypes[reference.type],
      targetId: reference.id,
    })),
  );
}
