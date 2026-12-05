import {
  createWebhook,
  deleteWebhook,
  enqueueTestWebhookDelivery,
  listWebhookDeliveries,
  listWebhooks,
  replayWebhookDelivery,
  updateWebhook,
  WEBHOOK_EVENTS,
} from "@app/core";
import { z } from "zod";
import { getEnv } from "@/server/env";
import { protectedProcedure, router } from "../trpc";

const event = z.enum(WEBHOOK_EVENTS);

export const webhooksRouter = router({
  list: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listWebhooks(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  deliveries: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listWebhookDeliveries(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  create: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(80),
        url: z.string().url(),
        events: z.array(event).min(1),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        createWebhook(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
          appSecret: getEnv().APP_SECRET,
        }),
      ),
    ),

  update: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        webhookId: z.string().uuid(),
        name: z.string().trim().min(1).max(80).optional(),
        url: z.string().url().optional(),
        events: z.array(event).min(1).optional(),
        enabled: z.boolean().optional(),
        rotateSecret: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        updateWebhook(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
          appSecret: getEnv().APP_SECRET,
        }),
      ),
    ),

  delete: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), webhookId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        deleteWebhook(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  replay: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), deliveryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        replayWebhookDelivery(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  test: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), webhookId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        enqueueTestWebhookDelivery(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),
});
