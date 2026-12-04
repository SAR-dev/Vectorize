import {
  type Database,
  type FieldType,
  type IssueType,
  issueEvents,
  issueFieldValues,
  memberships,
  type ProjectField,
  type ProjectIssueType,
  projectEvents,
  projectFields,
  projectIssueTypes,
  users,
} from "@app/db";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

export const ISSUE_TYPE_KEY_PATTERN = /^[a-z][a-z0-9_]{1,19}$/;
export const FIELD_KEY_PATTERN = /^[a-z][a-z0-9_]{1,39}$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const baseIssueTypes = new Set<IssueType>(["epic", "story", "task", "bug", "subtask"]);
const fieldTypes = new Set<FieldType>([
  "text",
  "textarea",
  "number",
  "select",
  "multi_select",
  "date",
  "checkbox",
  "user",
  "url",
]);

export type SelectOption = {
  id: string;
  label: string;
  color?: string | null;
};

export type FieldConfig = {
  maxLength?: number;
  min?: number;
  max?: number;
  precision?: number;
  options?: SelectOption[];
  memberOnly?: boolean;
};

export type ProjectActor = {
  projectId: string;
  actorId: string;
  instanceAdmin: boolean;
};

type ActorInput = ProjectActor;

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

async function requireProjectAdmin(
  db: Pick<Database, "select">,
  input: ActorInput,
  action: "manage_issue_types" | "manage_fields",
) {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  assertCan(context.access, action);
  return context;
}

function normalizeName(value: string, max: number): string {
  const name = value.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Name is required", { reason: "NAME_REQUIRED" });
  }
  if (name.length > max) {
    throw new AppError("BAD_REQUEST", "Name is too long", { reason: "NAME_TOO_LONG" });
  }
  return name;
}

function normalizeIssueTypeKey(value: string): string {
  const key = value.trim().toLowerCase();
  if (!ISSUE_TYPE_KEY_PATTERN.test(key)) {
    throw new AppError("BAD_REQUEST", "Invalid issue type key", { reason: "KEY_INVALID" });
  }
  return key;
}

function normalizeFieldKey(value: string): string {
  const key = value.trim().toLowerCase();
  if (!FIELD_KEY_PATTERN.test(key)) {
    throw new AppError("BAD_REQUEST", "Invalid field key", { reason: "KEY_INVALID" });
  }
  return key;
}

function assertBaseType(value: IssueType): IssueType {
  if (!baseIssueTypes.has(value)) {
    throw new AppError("BAD_REQUEST", "Invalid base issue type", { reason: "BASE_TYPE_INVALID" });
  }
  return value;
}

function assertFieldType(value: FieldType): FieldType {
  if (!fieldTypes.has(value)) {
    throw new AppError("BAD_REQUEST", "Invalid field type", { reason: "FIELD_TYPE_INVALID" });
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalNumber(value: unknown, name: string): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new AppError("BAD_REQUEST", `${name} must be a number`, { reason: "CONFIG_INVALID" });
  }
  return value;
}

function normalizeOptions(value: unknown): SelectOption[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) {
    throw new AppError("BAD_REQUEST", "Provide between 1 and 100 options", {
      reason: "OPTIONS_INVALID",
    });
  }

  const options: SelectOption[] = [];
  const ids = new Set<string>();

  for (const raw of value) {
    if (!isRecord(raw)) {
      throw new AppError("BAD_REQUEST", "Invalid option", { reason: "OPTIONS_INVALID" });
    }

    const label = typeof raw.label === "string" ? raw.label.trim() : "";
    if (!label || label.length > 80) {
      throw new AppError("BAD_REQUEST", "Option labels must be 1–80 characters", {
        reason: "OPTIONS_INVALID",
      });
    }

    const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : newId();
    if (ids.has(id)) {
      throw new AppError("BAD_REQUEST", "Option ids must be unique", {
        reason: "OPTIONS_INVALID",
      });
    }
    ids.add(id);

    options.push({
      id,
      label,
      color: typeof raw.color === "string" ? raw.color : null,
    });
  }

  return options;
}

export function normalizeFieldConfig(type: FieldType, raw: unknown): FieldConfig {
  const config = isRecord(raw) ? raw : {};

  if (type === "text" || type === "textarea") {
    const maxLength = optionalNumber(config.maxLength, "maxLength");
    if (maxLength !== undefined && (maxLength < 1 || maxLength > 100_000)) {
      throw new AppError("BAD_REQUEST", "maxLength must be between 1 and 100000", {
        reason: "CONFIG_INVALID",
      });
    }
    return maxLength === undefined ? {} : { maxLength };
  }

  if (type === "number") {
    const min = optionalNumber(config.min, "min");
    const max = optionalNumber(config.max, "max");
    const precision = optionalNumber(config.precision, "precision");
    if (
      precision !== undefined &&
      (!Number.isInteger(precision) || precision < 0 || precision > 6)
    ) {
      throw new AppError("BAD_REQUEST", "precision must be between 0 and 6", {
        reason: "CONFIG_INVALID",
      });
    }
    if (min !== undefined && max !== undefined && min > max) {
      throw new AppError("BAD_REQUEST", "min cannot be greater than max", {
        reason: "CONFIG_INVALID",
      });
    }
    return {
      ...(min === undefined ? {} : { min }),
      ...(max === undefined ? {} : { max }),
      ...(precision === undefined ? {} : { precision }),
    };
  }

  if (type === "select" || type === "multi_select") {
    return { options: normalizeOptions(config.options) };
  }

  if (type === "user") {
    return { memberOnly: config.memberOnly === undefined ? true : Boolean(config.memberOnly) };
  }

  return {};
}

function validDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

async function isProjectMember(
  tx: Pick<Database, "select">,
  projectId: string,
  userId: string,
): Promise<boolean> {
  const [membership] = await tx
    .select({ id: memberships.id })
    .from(memberships)
    .where(
      and(
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, projectId),
        eq(memberships.userId, userId),
      ),
    )
    .limit(1);

  return Boolean(membership);
}

async function isActiveUser(tx: Pick<Database, "select">, userId: string): Promise<boolean> {
  const [user] = await tx
    .select({ id: users.id, status: users.status, placeholder: users.isPlaceholder })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return Boolean(user && user.status === "active" && !user.placeholder);
}

export async function normalizeFieldValue(
  tx: Pick<Database, "select">,
  projectId: string,
  field: ProjectField,
  raw: unknown,
): Promise<unknown | null> {
  if (raw === null || raw === undefined) {
    return null;
  }

  const config = normalizeFieldConfig(field.type, field.config);

  if (field.type === "text" || field.type === "textarea") {
    if (typeof raw !== "string") {
      throw new AppError("BAD_REQUEST", "Expected text", { reason: "FIELD_INVALID" });
    }
    const text = raw.trim();
    if (!text) {
      return null;
    }
    if (config.maxLength !== undefined && text.length > config.maxLength) {
      throw new AppError("BAD_REQUEST", "Text is too long", { reason: "FIELD_INVALID" });
    }
    return text;
  }

  if (field.type === "number") {
    const value = typeof raw === "string" ? Number(raw.trim()) : raw;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new AppError("BAD_REQUEST", "Expected a number", { reason: "FIELD_INVALID" });
    }
    if (config.min !== undefined && value < config.min) {
      throw new AppError("BAD_REQUEST", "Number is below the minimum", {
        reason: "FIELD_INVALID",
      });
    }
    if (config.max !== undefined && value > config.max) {
      throw new AppError("BAD_REQUEST", "Number is above the maximum", {
        reason: "FIELD_INVALID",
      });
    }
    if (config.precision !== undefined) {
      const scaled = value * 10 ** config.precision;
      if (Math.abs(scaled - Math.round(scaled)) > 1e-9) {
        throw new AppError("BAD_REQUEST", "Too many decimal places", { reason: "FIELD_INVALID" });
      }
    }
    return value;
  }

  if (field.type === "select") {
    if (typeof raw !== "string" || !config.options?.some((option) => option.id === raw)) {
      throw new AppError("BAD_REQUEST", "Unknown option", { reason: "FIELD_INVALID" });
    }
    return raw;
  }

  if (field.type === "multi_select") {
    if (!Array.isArray(raw)) {
      throw new AppError("BAD_REQUEST", "Expected a list of options", {
        reason: "FIELD_INVALID",
      });
    }
    const values = [...new Set(raw.filter((value): value is string => typeof value === "string"))];
    if (values.length !== raw.length) {
      throw new AppError("BAD_REQUEST", "Options must be unique strings", {
        reason: "FIELD_INVALID",
      });
    }
    for (const value of values) {
      if (!config.options?.some((option) => option.id === value)) {
        throw new AppError("BAD_REQUEST", "Unknown option", { reason: "FIELD_INVALID" });
      }
    }
    return values.length === 0 ? null : values;
  }

  if (field.type === "date") {
    if (typeof raw !== "string" || !validDate(raw)) {
      throw new AppError("BAD_REQUEST", "Expected a date (YYYY-MM-DD)", {
        reason: "FIELD_INVALID",
      });
    }
    return raw;
  }

  if (field.type === "checkbox") {
    if (typeof raw !== "boolean") {
      throw new AppError("BAD_REQUEST", "Expected true or false", { reason: "FIELD_INVALID" });
    }
    return raw;
  }

  if (field.type === "user") {
    if (typeof raw !== "string" || !raw.trim()) {
      throw new AppError("BAD_REQUEST", "Expected a user id", { reason: "FIELD_INVALID" });
    }
    const userId = raw.trim();
    const allowed =
      config.memberOnly === false
        ? await isActiveUser(tx, userId)
        : await isProjectMember(tx, projectId, userId);
    if (!allowed) {
      throw new AppError("BAD_REQUEST", "User is not available in this project", {
        reason: "FIELD_INVALID",
      });
    }
    return userId;
  }

  if (field.type === "url") {
    if (typeof raw !== "string") {
      throw new AppError("BAD_REQUEST", "Expected a URL", { reason: "FIELD_INVALID" });
    }
    const value = raw.trim();
    if (!value) {
      return null;
    }
    if (value.length > 2000) {
      throw new AppError("BAD_REQUEST", "URL is too long", { reason: "FIELD_INVALID" });
    }
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Unsupported protocol");
      }
    } catch {
      throw new AppError("BAD_REQUEST", "Expected an http(s) URL", { reason: "FIELD_INVALID" });
    }
    return value;
  }

  throw new AppError("BAD_REQUEST", "Unsupported field type", { reason: "FIELD_TYPE_INVALID" });
}

async function writeProjectEvent(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    type: string;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  await tx.insert(projectEvents).values({
    id: newId(),
    projectId: input.projectId,
    actorId: input.actorId,
    type: input.type,
    payload: input.payload,
  });
}

export async function listProjectIssueTypes(
  db: Pick<Database, "select">,
  projectId: string,
  options: { includeArchived?: boolean } = {},
): Promise<ProjectIssueType[]> {
  const conditions = [eq(projectIssueTypes.projectId, projectId)];
  if (!options.includeArchived) {
    conditions.push(isNull(projectIssueTypes.archivedAt));
  }

  return db
    .select()
    .from(projectIssueTypes)
    .where(and(...conditions))
    .orderBy(asc(projectIssueTypes.position), asc(projectIssueTypes.name));
}

export async function getDefaultIssueType(
  db: Pick<Database, "select">,
  projectId: string,
): Promise<ProjectIssueType | null> {
  const [type] = await db
    .select()
    .from(projectIssueTypes)
    .where(
      and(
        eq(projectIssueTypes.projectId, projectId),
        eq(projectIssueTypes.isDefault, true),
        isNull(projectIssueTypes.archivedAt),
      ),
    )
    .limit(1);

  return type ?? null;
}

export async function createProjectIssueType(
  tx: Transaction,
  input: ActorInput & {
    key: string;
    name: string;
    baseType: IssueType;
    icon?: string;
    color?: string | null;
    position?: number;
    isDefault?: boolean;
  },
): Promise<ProjectIssueType> {
  await requireProjectAdmin(tx, input, "manage_issue_types");

  const key = normalizeIssueTypeKey(input.key);
  const name = normalizeName(input.name, 60);
  const baseType = assertBaseType(input.baseType);
  const currentDefault = await getDefaultIssueType(tx, input.projectId);
  const isDefault = input.isDefault ?? currentDefault === null;
  if (isDefault) {
    await tx
      .update(projectIssueTypes)
      .set({ isDefault: false })
      .where(
        and(
          eq(projectIssueTypes.projectId, input.projectId),
          eq(projectIssueTypes.isDefault, true),
        ),
      );
  }

  const [maxRow] = await tx
    .select({ position: sql<number>`coalesce(max(${projectIssueTypes.position}), -1)` })
    .from(projectIssueTypes)
    .where(eq(projectIssueTypes.projectId, input.projectId));

  try {
    const [type] = await tx
      .insert(projectIssueTypes)
      .values({
        id: newId(),
        projectId: input.projectId,
        key,
        name,
        baseType,
        icon: input.icon?.trim() || baseType,
        color: input.color ?? null,
        position: input.position ?? Number(maxRow?.position ?? -1) + 1,
        isDefault,
      })
      .returning();

    if (!type) {
      throw new AppError("INTERNAL", "Could not create the issue type");
    }

    await writeProjectEvent(tx, {
      projectId: input.projectId,
      actorId: input.actorId,
      type: "issue_type_created",
      payload: { issueTypeId: type.id, key: type.key, baseType: type.baseType },
    });

    return type;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "An issue type with that key or name already exists", {
        reason: "ISSUE_TYPE_TAKEN",
        cause: error,
      });
    }
    throw error;
  }
}

export async function updateProjectIssueType(
  tx: Transaction,
  input: ActorInput & {
    issueTypeId: string;
    name?: string;
    icon?: string;
    color?: string | null;
    position?: number;
    isDefault?: boolean;
  },
): Promise<ProjectIssueType> {
  await requireProjectAdmin(tx, input, "manage_issue_types");

  const [type] = await tx
    .select()
    .from(projectIssueTypes)
    .where(
      and(
        eq(projectIssueTypes.id, input.issueTypeId),
        eq(projectIssueTypes.projectId, input.projectId),
      ),
    )
    .limit(1);

  if (!type) {
    throw new AppError("NOT_FOUND", "Issue type not found");
  }

  if (input.isDefault && type.archivedAt) {
    throw new AppError("BAD_REQUEST", "An archived issue type cannot be the default", {
      reason: "ISSUE_TYPE_ARCHIVED",
    });
  }

  if (input.isDefault === false && type.isDefault) {
    throw new AppError("BAD_REQUEST", "A project needs a default issue type", {
      reason: "DEFAULT_REQUIRED",
    });
  }

  if (input.isDefault) {
    await tx
      .update(projectIssueTypes)
      .set({ isDefault: false })
      .where(
        and(
          eq(projectIssueTypes.projectId, input.projectId),
          eq(projectIssueTypes.isDefault, true),
        ),
      );
  }

  try {
    const [updated] = await tx
      .update(projectIssueTypes)
      .set({
        ...(input.name === undefined ? {} : { name: normalizeName(input.name, 60) }),
        ...(input.icon === undefined ? {} : { icon: input.icon.trim() || type.baseType }),
        ...(input.color === undefined ? {} : { color: input.color }),
        ...(input.position === undefined ? {} : { position: input.position }),
        ...(input.isDefault === undefined ? {} : { isDefault: input.isDefault }),
      })
      .where(eq(projectIssueTypes.id, type.id))
      .returning();

    if (!updated) {
      throw new AppError("INTERNAL", "Could not update the issue type");
    }

    await writeProjectEvent(tx, {
      projectId: input.projectId,
      actorId: input.actorId,
      type: "issue_type_updated",
      payload: { issueTypeId: type.id, key: type.key },
    });

    return updated;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "An issue type with that name already exists", {
        reason: "ISSUE_TYPE_TAKEN",
        cause: error,
      });
    }
    throw error;
  }
}

export async function archiveProjectIssueType(
  tx: Transaction,
  input: ActorInput & { issueTypeId: string; replacementTypeId?: string | null },
): Promise<ProjectIssueType> {
  await requireProjectAdmin(tx, input, "manage_issue_types");

  const [type] = await tx
    .select()
    .from(projectIssueTypes)
    .where(
      and(
        eq(projectIssueTypes.id, input.issueTypeId),
        eq(projectIssueTypes.projectId, input.projectId),
      ),
    )
    .limit(1);

  if (!type) {
    throw new AppError("NOT_FOUND", "Issue type not found");
  }

  if (type.archivedAt) {
    return type;
  }

  if (type.isDefault) {
    if (!input.replacementTypeId || input.replacementTypeId === type.id) {
      throw new AppError("BAD_REQUEST", "Choose a replacement default issue type", {
        reason: "REPLACEMENT_REQUIRED",
      });
    }

    const [replacement] = await tx
      .select()
      .from(projectIssueTypes)
      .where(
        and(
          eq(projectIssueTypes.id, input.replacementTypeId),
          eq(projectIssueTypes.projectId, input.projectId),
          isNull(projectIssueTypes.archivedAt),
        ),
      )
      .limit(1);

    if (!replacement) {
      throw new AppError("BAD_REQUEST", "Replacement issue type not found", {
        reason: "REPLACEMENT_NOT_FOUND",
      });
    }

    await tx
      .update(projectIssueTypes)
      .set({ isDefault: false })
      .where(eq(projectIssueTypes.id, type.id));
    await tx
      .update(projectIssueTypes)
      .set({ isDefault: true })
      .where(eq(projectIssueTypes.id, replacement.id));
  }

  const [archived] = await tx
    .update(projectIssueTypes)
    .set({ archivedAt: new Date(), isDefault: false })
    .where(eq(projectIssueTypes.id, type.id))
    .returning();

  if (!archived) {
    throw new AppError("INTERNAL", "Could not archive the issue type");
  }

  await writeProjectEvent(tx, {
    projectId: input.projectId,
    actorId: input.actorId,
    type: "issue_type_archived",
    payload: { issueTypeId: type.id, key: type.key },
  });

  return archived;
}

export async function listProjectFields(
  db: Pick<Database, "select">,
  projectId: string,
  options: { includeArchived?: boolean } = {},
): Promise<ProjectField[]> {
  const conditions = [eq(projectFields.projectId, projectId)];
  if (!options.includeArchived) {
    conditions.push(isNull(projectFields.archivedAt));
  }

  return db
    .select()
    .from(projectFields)
    .where(and(...conditions))
    .orderBy(asc(projectFields.position), asc(projectFields.name));
}

export async function createProjectField(
  tx: Transaction,
  input: ActorInput & {
    key: string;
    name: string;
    type: FieldType;
    config?: unknown;
    required?: boolean;
    position?: number;
  },
): Promise<ProjectField> {
  await requireProjectAdmin(tx, input, "manage_fields");

  const key = normalizeFieldKey(input.key);
  const name = normalizeName(input.name, 80);
  const type = assertFieldType(input.type);
  const config = normalizeFieldConfig(type, input.config ?? {});

  const [maxRow] = await tx
    .select({ position: sql<number>`coalesce(max(${projectFields.position}), -1)` })
    .from(projectFields)
    .where(eq(projectFields.projectId, input.projectId));

  try {
    const [field] = await tx
      .insert(projectFields)
      .values({
        id: newId(),
        projectId: input.projectId,
        key,
        name,
        type,
        config: config as Record<string, unknown>,
        required: Boolean(input.required),
        position: input.position ?? Number(maxRow?.position ?? -1) + 1,
      })
      .returning();

    if (!field) {
      throw new AppError("INTERNAL", "Could not create the field");
    }

    await writeProjectEvent(tx, {
      projectId: input.projectId,
      actorId: input.actorId,
      type: "field_created",
      payload: { fieldId: field.id, key: field.key, fieldType: field.type },
    });

    return field;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "A field with that key already exists", {
        reason: "FIELD_KEY_TAKEN",
        cause: error,
      });
    }
    throw error;
  }
}

async function optionIdsInUse(tx: Transaction, fieldId: string): Promise<Set<string>> {
  const rows = await tx
    .select({ value: issueFieldValues.value })
    .from(issueFieldValues)
    .where(eq(issueFieldValues.fieldId, fieldId));

  const ids = new Set<string>();
  for (const row of rows) {
    if (typeof row.value === "string") {
      ids.add(row.value);
    } else if (Array.isArray(row.value)) {
      for (const value of row.value) {
        if (typeof value === "string") {
          ids.add(value);
        }
      }
    }
  }
  return ids;
}

export async function updateProjectField(
  tx: Transaction,
  input: ActorInput & {
    fieldId: string;
    name?: string;
    config?: unknown;
    required?: boolean;
    position?: number;
  },
): Promise<ProjectField> {
  await requireProjectAdmin(tx, input, "manage_fields");

  const [field] = await tx
    .select()
    .from(projectFields)
    .where(and(eq(projectFields.id, input.fieldId), eq(projectFields.projectId, input.projectId)))
    .limit(1);

  if (!field) {
    throw new AppError("NOT_FOUND", "Field not found");
  }

  let config = field.config;
  if (input.config !== undefined) {
    const nextConfig = normalizeFieldConfig(field.type, input.config);
    if (field.type === "select" || field.type === "multi_select") {
      const used = await optionIdsInUse(tx, field.id);
      const remaining = new Set(nextConfig.options?.map((option) => option.id) ?? []);
      for (const optionId of used) {
        if (!remaining.has(optionId)) {
          throw new AppError("BAD_REQUEST", "An option in use cannot be removed", {
            reason: "OPTION_IN_USE",
          });
        }
      }
    }
    config = nextConfig as Record<string, unknown>;
  }

  const [updated] = await tx
    .update(projectFields)
    .set({
      ...(input.name === undefined ? {} : { name: normalizeName(input.name, 80) }),
      ...(input.config === undefined ? {} : { config }),
      ...(input.required === undefined ? {} : { required: input.required }),
      ...(input.position === undefined ? {} : { position: input.position }),
    })
    .where(eq(projectFields.id, field.id))
    .returning();

  if (!updated) {
    throw new AppError("INTERNAL", "Could not update the field");
  }

  await writeProjectEvent(tx, {
    projectId: input.projectId,
    actorId: input.actorId,
    type: "field_updated",
    payload: { fieldId: field.id, key: field.key },
  });

  return updated;
}

export async function archiveProjectField(
  tx: Transaction,
  input: ActorInput & { fieldId: string },
): Promise<ProjectField> {
  await requireProjectAdmin(tx, input, "manage_fields");

  const [field] = await tx
    .select()
    .from(projectFields)
    .where(and(eq(projectFields.id, input.fieldId), eq(projectFields.projectId, input.projectId)))
    .limit(1);

  if (!field) {
    throw new AppError("NOT_FOUND", "Field not found");
  }

  if (field.archivedAt) {
    return field;
  }

  const [archived] = await tx
    .update(projectFields)
    .set({ archivedAt: new Date() })
    .where(eq(projectFields.id, field.id))
    .returning();

  if (!archived) {
    throw new AppError("INTERNAL", "Could not archive the field");
  }

  await writeProjectEvent(tx, {
    projectId: input.projectId,
    actorId: input.actorId,
    type: "field_archived",
    payload: { fieldId: field.id, key: field.key },
  });

  return archived;
}

export async function reorderProjectFields(
  tx: Transaction,
  input: ActorInput & { fieldIds: string[] },
): Promise<void> {
  await requireProjectAdmin(tx, input, "manage_fields");

  if (input.fieldIds.length === 0) {
    return;
  }

  if (input.fieldIds.length !== new Set(input.fieldIds).size) {
    throw new AppError("BAD_REQUEST", "Field ids must be unique", {
      reason: "FIELD_INVALID",
    });
  }

  const fields = await tx
    .select({ id: projectFields.id })
    .from(projectFields)
    .where(
      and(eq(projectFields.projectId, input.projectId), inArray(projectFields.id, input.fieldIds)),
    );

  if (fields.length !== new Set(input.fieldIds).size) {
    throw new AppError("BAD_REQUEST", "One or more fields are invalid", {
      reason: "FIELD_INVALID",
    });
  }

  for (const [position, fieldId] of input.fieldIds.entries()) {
    await tx
      .update(projectFields)
      .set({ position })
      .where(and(eq(projectFields.id, fieldId), eq(projectFields.projectId, input.projectId)));
  }

  await writeProjectEvent(tx, {
    projectId: input.projectId,
    actorId: input.actorId,
    type: "fields_reordered",
    payload: { fieldIds: input.fieldIds },
  });
}

export type IssueFieldValueInput = {
  fieldId: string;
  value: unknown;
};

export async function validateIssueFieldValues(
  tx: Transaction,
  input: {
    projectId: string;
    values: IssueFieldValueInput[];
    mode: "create" | "update";
  },
): Promise<Array<{ field: ProjectField; value: unknown | null }>> {
  const uniqueIds = [...new Set(input.values.map((value) => value.fieldId))];
  if (uniqueIds.length !== input.values.length) {
    throw new AppError("BAD_REQUEST", "A field can only appear once", {
      reason: "FIELD_INVALID",
    });
  }

  const fields =
    uniqueIds.length === 0
      ? []
      : await tx
          .select()
          .from(projectFields)
          .where(
            and(eq(projectFields.projectId, input.projectId), inArray(projectFields.id, uniqueIds)),
          );

  if (fields.length !== uniqueIds.length) {
    throw new AppError("BAD_REQUEST", "One or more fields are invalid", {
      reason: "FIELD_INVALID",
    });
  }

  const fieldById = new Map(fields.map((field) => [field.id, field]));
  const normalized: Array<{ field: ProjectField; value: unknown | null }> = [];

  for (const entry of input.values) {
    const field = fieldById.get(entry.fieldId);
    if (!field) {
      throw new AppError("BAD_REQUEST", "Unknown field", { reason: "FIELD_INVALID" });
    }
    if (field.archivedAt) {
      throw new AppError("BAD_REQUEST", "This field is archived", {
        reason: "FIELD_ARCHIVED",
      });
    }

    const value = await normalizeFieldValue(tx, input.projectId, field, entry.value);
    if (input.mode === "update" && field.required && value === null) {
      throw new AppError("BAD_REQUEST", `${field.name} is required`, {
        reason: "FIELD_REQUIRED",
      });
    }
    normalized.push({ field, value });
  }

  if (input.mode === "create") {
    const requiredFields = await tx
      .select()
      .from(projectFields)
      .where(
        and(
          eq(projectFields.projectId, input.projectId),
          eq(projectFields.required, true),
          isNull(projectFields.archivedAt),
        ),
      );

    const provided = new Map(normalized.map((entry) => [entry.field.id, entry.value]));
    for (const field of requiredFields) {
      if (provided.get(field.id) === null || provided.get(field.id) === undefined) {
        throw new AppError("BAD_REQUEST", `${field.name} is required`, {
          reason: "FIELD_REQUIRED",
        });
      }
    }
  }

  return normalized;
}

export async function applyIssueFieldValues(
  tx: Transaction,
  input: {
    issueId: string;
    projectId: string;
    actorId: string;
    values: Array<{ field: ProjectField; value: unknown | null }>;
    writeEvents: boolean;
  },
): Promise<void> {
  if (input.values.length === 0) {
    return;
  }

  const existing = await tx
    .select()
    .from(issueFieldValues)
    .where(
      and(
        eq(issueFieldValues.issueId, input.issueId),
        inArray(
          issueFieldValues.fieldId,
          input.values.map((entry) => entry.field.id),
        ),
      ),
    );
  const existingById = new Map(existing.map((row) => [row.fieldId, row.value]));

  for (const { field, value } of input.values) {
    const previous = existingById.get(field.id) ?? null;

    if (value === null) {
      await tx
        .delete(issueFieldValues)
        .where(
          and(eq(issueFieldValues.issueId, input.issueId), eq(issueFieldValues.fieldId, field.id)),
        );
    } else {
      await tx
        .insert(issueFieldValues)
        .values({
          issueId: input.issueId,
          fieldId: field.id,
          value,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [issueFieldValues.issueId, issueFieldValues.fieldId],
          set: { value, updatedAt: new Date() },
        });
    }

    if (
      input.writeEvents &&
      JSON.stringify(previous) !== JSON.stringify(value) &&
      previous !== value
    ) {
      await tx.insert(issueEvents).values({
        id: newId(),
        issueId: input.issueId,
        actorId: input.actorId,
        type: "field_changed",
        payload: { fieldId: field.id, fieldKey: field.key, from: previous, to: value },
      });
    }
  }
}

export type IssueListField = Pick<
  ProjectField,
  "id" | "key" | "name" | "type" | "config" | "required" | "position"
>;

export async function listIssueFieldValuesForIssues(
  db: Pick<Database, "select">,
  issueIds: string[],
): Promise<Map<string, Array<{ field: IssueListField; value: unknown }>>> {
  const result = new Map<string, Array<{ field: IssueListField; value: unknown }>>();
  if (issueIds.length === 0) {
    return result;
  }

  const rows = await db
    .select({
      issueId: issueFieldValues.issueId,
      field: projectFields,
      value: issueFieldValues.value,
    })
    .from(issueFieldValues)
    .innerJoin(projectFields, eq(projectFields.id, issueFieldValues.fieldId))
    .where(inArray(issueFieldValues.issueId, issueIds))
    .orderBy(asc(projectFields.position), asc(projectFields.name));

  for (const row of rows) {
    const list = result.get(row.issueId) ?? [];
    list.push({
      field: {
        id: row.field.id,
        key: row.field.key,
        name: row.field.name,
        type: row.field.type,
        config: row.field.config,
        required: row.field.required,
        position: row.field.position,
      },
      value: row.value,
    });
    result.set(row.issueId, list);
  }

  return result;
}

export function customFieldSearchText(
  values: Array<{ field: ProjectField; value: unknown | null }>,
): string {
  return values
    .filter(
      (entry) =>
        (entry.field.type === "text" ||
          entry.field.type === "textarea" ||
          entry.field.type === "url") &&
        typeof entry.value === "string",
    )
    .map((entry) => String(entry.value))
    .join(" ");
}

export async function issueCustomSearchText(
  db: Pick<Database, "select">,
  issueId: string,
): Promise<string> {
  const rows = await db
    .select({ value: issueFieldValues.value, type: projectFields.type })
    .from(issueFieldValues)
    .innerJoin(projectFields, eq(projectFields.id, issueFieldValues.fieldId))
    .where(
      and(
        eq(issueFieldValues.issueId, issueId),
        inArray(projectFields.type, ["text", "textarea", "url"]),
      ),
    );

  return rows
    .filter((row) => typeof row.value === "string")
    .map((row) => String(row.value))
    .join(" ");
}

export async function listIssueFieldValues(
  db: Pick<Database, "select">,
  issueId: string,
): Promise<Array<{ field: ProjectField; value: unknown }>> {
  const rows = await db
    .select({ field: projectFields, value: issueFieldValues.value })
    .from(issueFieldValues)
    .innerJoin(projectFields, eq(projectFields.id, issueFieldValues.fieldId))
    .where(eq(issueFieldValues.issueId, issueId))
    .orderBy(asc(projectFields.position), asc(projectFields.name));

  return rows;
}

export async function resolveIssueType(
  tx: Pick<Database, "select">,
  input: {
    projectId: string;
    issueTypeId?: string | null;
    type?: IssueType;
  },
): Promise<ProjectIssueType> {
  if (input.issueTypeId) {
    const [type] = await tx
      .select()
      .from(projectIssueTypes)
      .where(
        and(
          eq(projectIssueTypes.id, input.issueTypeId),
          eq(projectIssueTypes.projectId, input.projectId),
          isNull(projectIssueTypes.archivedAt),
        ),
      )
      .limit(1);

    if (!type) {
      throw new AppError("BAD_REQUEST", "Issue type not found", {
        reason: "ISSUE_TYPE_NOT_FOUND",
      });
    }

    if (input.type && input.type !== type.baseType) {
      throw new AppError("BAD_REQUEST", "Issue type does not match its base type", {
        reason: "ISSUE_TYPE_MISMATCH",
      });
    }

    return type;
  }

  if (input.type) {
    const [type] = await tx
      .select()
      .from(projectIssueTypes)
      .where(
        and(
          eq(projectIssueTypes.projectId, input.projectId),
          eq(projectIssueTypes.baseType, input.type),
          isNull(projectIssueTypes.archivedAt),
        ),
      )
      .orderBy(asc(projectIssueTypes.position))
      .limit(1);

    if (!type) {
      throw new AppError("BAD_REQUEST", "No issue type exists for that base type", {
        reason: "ISSUE_TYPE_NOT_FOUND",
      });
    }

    return type;
  }

  const fallback = await getDefaultIssueType(tx, input.projectId);
  if (!fallback) {
    throw new AppError("BAD_REQUEST", "No issue type is available", {
      reason: "ISSUE_TYPE_NOT_FOUND",
    });
  }

  return fallback;
}
