import {
  AppError,
  inviteUser,
  listUsersForAdmin,
  mergePlaceholderUser,
  type OutgoingEmail,
  revokeInvitation,
} from "@app/core";
import { after } from "next/server";
import { z } from "zod";
import { deliverEmail } from "../mailer";
import { protectedProcedure, router } from "../trpc";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function inviteEmail(input: {
  to: string;
  name: string;
  isAdmin: boolean;
  appUrl: string;
}): OutgoingEmail {
  const loginUrl = `${input.appUrl.replace(/\/$/, "")}/login`;
  const role = input.isAdmin ? "an instance administrator" : "a member";
  const text = `${input.name},\n\nYou have been invited to Vectorize as ${role}.\n\nSign in with this email address: ${loginUrl}\n`;
  return {
    to: input.to,
    subject: "You are invited to Vectorize",
    text,
    html: `<p>${escapeHtml(input.name)},</p><p>You have been invited to Vectorize as ${role}.</p><p><a href="${escapeHtml(loginUrl)}">Sign in with this email address</a></p>`,
  };
}

function requireAdmin(user: { isAdmin: boolean }) {
  if (!user.isAdmin) {
    throw new AppError("NOT_FOUND", "Not found");
  }
}

export const adminRouter = router({
  users: protectedProcedure.query(async ({ ctx }) => {
    requireAdmin(ctx.auth.user);
    return listUsersForAdmin(ctx.db);
  }),

  mergePlaceholder: protectedProcedure
    .input(z.object({ placeholderId: z.string().uuid(), realUserId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) => mergePlaceholderUser(tx, input));
    }),

  invite: protectedProcedure
    .input(
      z.object({
        email: z.string().trim().email().max(320),
        name: z.string().trim().max(120).optional(),
        isAdmin: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      const invited = await ctx.db.transaction((tx) =>
        inviteUser(tx, {
          email: input.email,
          name: input.name,
          isAdmin: input.isAdmin,
          allowedEmailDomains: ctx.settings.allowedEmailDomains,
        }),
      );

      const email = inviteEmail({
        to: invited.email,
        name: invited.name,
        isAdmin: invited.isAdmin,
        appUrl: ctx.env.APP_URL,
      });
      const send = () =>
        deliverEmail(email, ctx.env).catch((error: unknown) => {
          console.error("[mail] invitation delivery failed", error);
        });
      try {
        after(send);
      } catch {
        void send();
      }

      return { id: invited.id, email: invited.email };
    }),

  revokeInvite: protectedProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      await ctx.db.transaction((tx) => revokeInvitation(tx, input));
      return { ok: true as const };
    }),
});
