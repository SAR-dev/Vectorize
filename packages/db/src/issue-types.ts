import { uuidv7 } from "uuidv7";
import type { Database } from "./client";
import { type IssueType, projectIssueTypes } from "./schema";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export const BASE_ISSUE_TYPES: ReadonlyArray<{
  key: string;
  name: string;
  baseType: IssueType;
  icon: string;
  position: number;
}> = [
  { key: "epic", name: "Epic", baseType: "epic", icon: "epic", position: 0 },
  { key: "story", name: "Story", baseType: "story", icon: "story", position: 1 },
  { key: "task", name: "Task", baseType: "task", icon: "task", position: 2 },
  { key: "bug", name: "Bug", baseType: "bug", icon: "bug", position: 3 },
  { key: "subtask", name: "Subtask", baseType: "subtask", icon: "subtask", position: 4 },
];

/** Seed the five default issue types for a new project in the caller's transaction. */
export async function seedProjectIssueTypes(tx: Transaction, projectId: string) {
  return tx
    .insert(projectIssueTypes)
    .values(
      BASE_ISSUE_TYPES.map((type) => ({
        id: uuidv7(),
        projectId,
        key: type.key,
        name: type.name,
        baseType: type.baseType,
        icon: type.icon,
        position: type.position,
        isDefault: type.baseType === "task",
      })),
    )
    .returning();
}
