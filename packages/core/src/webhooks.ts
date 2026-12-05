import { randomBytes } from "node:crypto";
import { type Database, webhookDeliveries, webhooks } from "@app/db";
import { and, asc, desc, eq } from "drizzle-orm";
import { writeAuditEvent } from "./audit";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { decryptImportSecret, encryptImportSecret } from "./import-secrets";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

export const WEBHOOK_EVENTS = [
  "issue.created",
  "issue.updated",
  "comment.created",
  "issue.deleted",
] as const;

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export type WebhookActor = {
  projectId: string;
  actorId: string;
  instanceAdmin: boolean;
};

const eventSet = new Set<string>(WEBHOOK_EVENTS);

async function requireWebhookAdmin(
  db: Pick<Database, "select">,
  input: WebhookActor,
): Promise<void> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "manage_webhooks");
}

function normalizeEvents(events: string[]): WebhookEvent[] {
  if (events.length === 0) {
    throw new AppError("BAD_REQUEST", "Choose at least one webhook event", {
      reason: "EVENTS_REQUIRED",
    });
  }
  const unique = [...new Set(events)];
  for (const event of unique) {
    if (!eventSet.has(event)) {
      throw new AppError("BAD_REQUEST", `Unsupported webhook event: ${event}`);
    }
  }
  return unique as WebhookEvent[];
}

function normalizeUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new AppError("BAD_REQUEST", "Webhook URL is invalid", {
      reason: "URL_INVALID",
    });
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new AppError("BAD_REQUEST", "Webhook URL must use http or https");
  }
  if (!isPublicWebhookHost(parsed.hostname)) {
    throw new AppError("BAD_REQUEST", "Webhook URL must use a public host", {
      reason: "URL_PRIVATE",
    });
  }
  return parsed.toString();
}

export function isPublicWebhookHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }
  if (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) {
    return false;
  }
  const parts = host.split(".").map((part) => Number(part));
  if (
    parts.length === 4 &&
    parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255)
  ) {
    const a = parts[0] ?? 0;
    const b = parts[1] ?? 0;
    if (
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a === 0
    ) {
      return false;
    }
  }
  return true;
}

function generateSecret(): string {
  return `whsec_${randomBytes(32).toString("base64url")}`;
}

function encryptSecret(secret: string, appSecret: string): string {
  return Buffer.from(encryptImportSecret(secret, appSecret)).toString("base64");
}

export function decryptWebhookSecret(secret: string, appSecret: string): string {
  return decryptImportSecret(Buffer.from(secret, "base64"), appSecret);
}

export async function listWebhooks(db: Pick<Database, "select">, input: WebhookActor) {
  await requireWebhookAdmin(db, input);
  return db
    .select({
      id: webhooks.id,
      name: webhooks.name,
      url: webhooks.url,
      events: webhooks.events,
      enabled: webhooks.enabled,
      failureCount: webhooks.failureCount,
      disabledAt: webhooks.disabledAt,
      createdAt: webhooks.createdAt,
      updatedAt: webhooks.updatedAt,
    })
    .from(webhooks)
    .where(eq(webhooks.projectId, input.projectId))
    .orderBy(asc(webhooks.createdAt));
}

export async function createWebhook(
  tx: Transaction,
  input: WebhookActor & {
    name: string;
    url: string;
    events: string[];
    appSecret: string;
  },
) {
  await requireWebhookAdmin(tx, input);
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Webhook name is required", { reason: "NAME_REQUIRED" });
  }
  if (name.length > 80) {
    throw new AppError("BAD_REQUEST", "Webhook name is too long");
  }
  const secret = generateSecret();
  const [webhook] = await tx
    .insert(webhooks)
    .values({
      id: newId(),
      projectId: input.projectId,
      name,
      url: normalizeUrl(input.url),
      secret: encryptSecret(secret, input.appSecret),
      events: normalizeEvents(input.events),
    })
    .returning();

  if (!webhook) {
    throw new AppError("INTERNAL", "Could not create the webhook");
  }
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "webhook.created",
    resourceType: "webhook",
    resourceId: webhook.id,
    metadata: { projectId: input.projectId, url: webhook.url, events: webhook.events },
  });
  return { webhook, secret };
}

export async function updateWebhook(
  tx: Transaction,
  input: WebhookActor & {
    webhookId: string;
    name?: string;
    url?: string;
    events?: string[];
    enabled?: boolean;
    rotateSecret?: boolean;
    appSecret: string;
  },
) {
  await requireWebhookAdmin(tx, input);
  const [existing] = await tx
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.id, input.webhookId), eq(webhooks.projectId, input.projectId)))
    .limit(1);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Webhook not found");
  }

  const secret = input.rotateSecret ? generateSecret() : null;
  const [webhook] = await tx
    .update(webhooks)
    .set({
      name: input.name?.trim() || existing.name,
      url: input.url ? normalizeUrl(input.url) : existing.url,
      events: input.events ? normalizeEvents(input.events) : existing.events,
      enabled: input.enabled ?? existing.enabled,
      secret: secret ? encryptSecret(secret, input.appSecret) : existing.secret,
      failureCount: input.enabled === true ? 0 : existing.failureCount,
      disabledAt: input.enabled === true ? null : existing.disabledAt,
      updatedAt: new Date(),
    })
    .where(eq(webhooks.id, existing.id))
    .returning();

  if (!webhook) {
    throw new AppError("NOT_FOUND", "Webhook not found");
  }
  return { webhook, secret };
}

export async function deleteWebhook(tx: Transaction, input: WebhookActor & { webhookId: string }) {
  await requireWebhookAdmin(tx, input);
  const [removed] = await tx
    .delete(webhooks)
    .where(and(eq(webhooks.id, input.webhookId), eq(webhooks.projectId, input.projectId)))
    .returning({ id: webhooks.id });
  if (!removed) {
    throw new AppError("NOT_FOUND", "Webhook not found");
  }
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "webhook.deleted",
    resourceType: "webhook",
    resourceId: input.webhookId,
    metadata: { projectId: input.projectId },
  });
  return { ok: true as const };
}

export async function listWebhookDeliveries(
  db: Pick<Database, "select">,
  input: WebhookActor & { limit?: number },
) {
  await requireWebhookAdmin(db, input);
  return db
    .select({
      id: webhookDeliveries.id,
      webhookId: webhookDeliveries.webhookId,
      webhookName: webhooks.name,
      eventType: webhookDeliveries.eventType,
      status: webhookDeliveries.status,
      attempts: webhookDeliveries.attempts,
      responseStatus: webhookDeliveries.responseStatus,
      error: webhookDeliveries.error,
      createdAt: webhookDeliveries.createdAt,
      deliveredAt: webhookDeliveries.deliveredAt,
    })
    .from(webhookDeliveries)
    .leftJoin(webhooks, eq(webhookDeliveries.webhookId, webhooks.id))
    .where(eq(webhookDeliveries.projectId, input.projectId))
    .orderBy(desc(webhookDeliveries.createdAt))
    .limit(Math.min(Math.max(input.limit ?? 25, 1), 100));
}

export async function enqueueTestWebhookDelivery(
  tx: Transaction,
  input: WebhookActor & { webhookId: string },
) {
  await requireWebhookAdmin(tx, input);
  const [webhook] = await tx
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.id, input.webhookId), eq(webhooks.projectId, input.projectId)))
    .limit(1);
  if (!webhook) {
    throw new AppError("NOT_FOUND", "Webhook not found");
  }

  await tx.insert(webhookDeliveries).values({
    id: newId(),
    webhookId: webhook.id,
    projectId: webhook.projectId,
    eventType: "webhook.test",
    payload: {
      type: "webhook.test",
      projectId: webhook.projectId,
      webhookId: webhook.id,
      occurredAt: new Date().toISOString(),
    },
  });
  return { ok: true as const };
}

export async function replayWebhookDelivery(
  tx: Transaction,
  input: WebhookActor & { deliveryId: string },
) {
  await requireWebhookAdmin(tx, input);
  const [updated] = await tx
    .update(webhookDeliveries)
    .set({
      status: "pending",
      attempts: 0,
      nextAttemptAt: new Date(),
      responseStatus: null,
      error: null,
      deliveredAt: null,
    })
    .where(
      and(
        eq(webhookDeliveries.id, input.deliveryId),
        eq(webhookDeliveries.projectId, input.projectId),
      ),
    )
    .returning({ id: webhookDeliveries.id });
  if (!updated) throw new AppError("NOT_FOUND", "Webhook delivery not found");
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "webhook.replayed",
    resourceType: "webhook_delivery",
    resourceId: input.deliveryId,
    metadata: { projectId: input.projectId },
  });
  return { ok: true as const };
}

export async function enqueueWebhookDeliveries(
  tx: Transaction,
  input: {
    projectId: string;
    eventType: string;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  const all = await tx
    .select({ id: webhooks.id, events: webhooks.events })
    .from(webhooks)
    .where(and(eq(webhooks.projectId, input.projectId), eq(webhooks.enabled, true)));
  const targets = all.filter((hook) => hook.events.includes(input.eventType));
  if (targets.length === 0) {
    return;
  }

  await tx.insert(webhookDeliveries).values(
    targets.map((hook) => ({
      id: newId(),
      webhookId: hook.id,
      projectId: input.projectId,
      eventType: input.eventType,
      payload: {
        type: input.eventType,
        projectId: input.projectId,
        occurredAt: new Date().toISOString(),
        ...input.payload,
      },
    })),
  );
}
