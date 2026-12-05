import { createHmac } from "node:crypto";
import type { Env } from "@app/config";
import { decryptWebhookSecret, isPublicWebhookHost } from "@app/core";
import { type Database, webhookDeliveries, webhooks } from "@app/db";
import { and, eq, inArray, lte, sql } from "drizzle-orm";

const MAX_ATTEMPTS = 5;
const BACKOFF_MINUTES = [1, 5, 15, 60, 360];

function nextAttempt(attempts: number, now: Date): Date {
  const minutes = BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)] ?? 60;
  return new Date(now.getTime() + minutes * 60_000);
}

function signature(secret: string, body: string): string {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}

export async function sendWebhookDeliveries(
  db: Database,
  env: Env,
  now = new Date(),
): Promise<number> {
  const due = await db
    .select({
      delivery: webhookDeliveries,
      webhook: webhooks,
    })
    .from(webhookDeliveries)
    .innerJoin(webhooks, eq(webhookDeliveries.webhookId, webhooks.id))
    .where(
      and(
        inArray(webhookDeliveries.status, ["pending", "failed"]),
        lte(webhookDeliveries.nextAttemptAt, now),
      ),
    )
    .limit(25);

  let delivered = 0;

  for (const row of due) {
    const delivery = row.delivery;
    const webhook = row.webhook;

    if (!webhook.enabled) {
      await db
        .update(webhookDeliveries)
        .set({ status: "dead", error: "Webhook is disabled" })
        .where(eq(webhookDeliveries.id, delivery.id));
      continue;
    }

    let hostname: string;
    try {
      hostname = new URL(webhook.url).hostname;
    } catch {
      await db
        .update(webhookDeliveries)
        .set({ status: "dead", error: "Webhook URL is invalid" })
        .where(eq(webhookDeliveries.id, delivery.id));
      continue;
    }
    if (!isPublicWebhookHost(hostname)) {
      await db
        .update(webhookDeliveries)
        .set({ status: "dead", error: "Webhook URL points to a private host" })
        .where(eq(webhookDeliveries.id, delivery.id));
      continue;
    }

    const body = JSON.stringify(delivery.payload);
    let secret: string;
    try {
      secret = decryptWebhookSecret(webhook.secret, env.APP_SECRET);
    } catch {
      await db
        .update(webhookDeliveries)
        .set({ status: "dead", error: "Could not decrypt the webhook secret" })
        .where(eq(webhookDeliveries.id, delivery.id));
      continue;
    }

    const attempts = delivery.attempts + 1;
    try {
      const response = await fetch(webhook.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "user-agent": "Vectorize-Webhooks/1.0",
          "x-vectorize-event": delivery.eventType,
          "x-vectorize-delivery": delivery.id,
          "x-vectorize-signature": signature(secret, body),
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });

      if (response.ok) {
        await db
          .update(webhookDeliveries)
          .set({
            status: "success",
            attempts,
            responseStatus: response.status,
            error: null,
            deliveredAt: now,
          })
          .where(eq(webhookDeliveries.id, delivery.id));
        await db
          .update(webhooks)
          .set({ failureCount: 0, updatedAt: now })
          .where(eq(webhooks.id, webhook.id));
        delivered += 1;
        continue;
      }

      await failDelivery(db, {
        deliveryId: delivery.id,
        webhookId: webhook.id,
        attempts,
        responseStatus: response.status,
        error: `HTTP ${response.status}`,
        now,
      });
    } catch (error) {
      await failDelivery(db, {
        deliveryId: delivery.id,
        webhookId: webhook.id,
        attempts,
        error: error instanceof Error ? error.message.slice(0, 500) : "Delivery failed",
        now,
      });
    }
  }

  return delivered;
}

async function failDelivery(
  db: Database,
  input: {
    deliveryId: string;
    webhookId: string;
    attempts: number;
    responseStatus?: number;
    error: string;
    now: Date;
  },
): Promise<void> {
  const dead = input.attempts >= MAX_ATTEMPTS;
  await db
    .update(webhookDeliveries)
    .set({
      status: dead ? "dead" : "failed",
      attempts: input.attempts,
      responseStatus: input.responseStatus ?? null,
      error: input.error,
      nextAttemptAt: dead ? input.now : nextAttempt(input.attempts, input.now),
    })
    .where(eq(webhookDeliveries.id, input.deliveryId));

  await db
    .update(webhooks)
    .set(
      dead
        ? {
            failureCount: sql`${webhooks.failureCount} + 1`,
            enabled: false,
            disabledAt: input.now,
            updatedAt: input.now,
          }
        : {
            failureCount: sql`${webhooks.failureCount} + 1`,
            updatedAt: input.now,
          },
    )
    .where(eq(webhooks.id, input.webhookId));
}
