import {
  AppError,
  beginTotpSetup,
  disableTotp,
  enableTotp,
  getNotificationPreferences,
  invalidLoginError,
  listSessions,
  requestLogin,
  revokeAllSessions,
  revokeSession,
  type SessionResult,
  setUserLocale,
  updateNotificationPreferences,
  verifyLoginCode,
  verifyLoginToken,
  verifyTotpLogin,
} from "@app/core";
import type { User } from "@app/db";
import { after } from "next/server";
import { z } from "zod";
import type { Context } from "../context";
import { deliverEmail } from "../mailer";
import { getMockAuth, isMockMode } from "../mock-db";
import { protectedProcedure, publicProcedure, router } from "../trpc";

const emailInput = z.string().trim().email().max(320);
const codeInput = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the six-digit code");
const notificationPreference = z.object({
  inApp: z.boolean(),
  email: z.enum(["instant", "digest", "off"]),
});
const notificationPreferencesInput = z.object({
  assigned: notificationPreference,
  mentioned: notificationPreference,
  comment: notificationPreference,
  issueUpdated: notificationPreference,
  pageEdited: notificationPreference,
});

function toPublicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarAttachmentId: user.avatarAttachmentId,
    isAdmin: user.isAdmin,
    status: user.status,
    timezone: user.timezone,
    locale: user.locale,
    prefs: user.prefs,
  };
}

function scheduleLoginEmail(
  email: NonNullable<Awaited<ReturnType<typeof requestLogin>>["email"]>,
  ctx: Context,
) {
  const send = () =>
    deliverEmail(email, ctx.env).catch((error: unknown) => {
      console.error("[mail] login email delivery failed", error);
    });

  try {
    after(send);
  } catch {
    // `after` is unavailable when a caller invokes the router outside a request (tests, CLI).
    void send();
  }
}

function finishLogin(ctx: Context, result: SessionResult) {
  ctx.setSessionCookie(result.token, result.expiresAt);

  if (result.user.locale) {
    ctx.setLocaleCookie(result.user.locale);
  }

  return {
    user: toPublicUser(result.user),
    expiresAt: result.expiresAt.toISOString(),
    mfaRequired: result.mfaRequired,
  };
}

async function finishMockLogin(ctx: Context) {
  const { user, session } = await getMockAuth();

  return finishLogin(ctx, {
    token: "mock-session",
    expiresAt: session.expiresAt,
    user,
    mfaRequired: false,
  });
}

export const authRouter = router({
  request: publicProcedure
    .input(z.object({ email: emailInput }))
    .mutation(async ({ ctx, input }) => {
      if (isMockMode()) {
        return { message: "Mock mode: use 000000 to sign in." };
      }

      const result = await ctx.db.transaction((tx) =>
        requestLogin(tx, {
          email: input.email,
          ip: ctx.ip,
          settings: ctx.settings,
        }),
      );

      if (result.email) {
        scheduleLoginEmail(result.email, ctx);
      }

      return {
        message: "If this address can sign in, we sent you an email.",
      };
    }),

  verifyToken: publicProcedure
    .input(z.object({ token: z.string().min(16).max(200) }))
    .mutation(async ({ ctx, input }) => {
      if (isMockMode()) {
        return finishMockLogin(ctx);
      }

      const attempt = await ctx.db.transaction((tx) =>
        verifyLoginToken(tx, {
          token: input.token,
          ip: ctx.ip,
          userAgent: ctx.userAgent,
          settings: ctx.settings,
        }),
      );

      if (!attempt.ok) {
        throw invalidLoginError();
      }

      return finishLogin(ctx, attempt.session);
    }),

  verifyCode: publicProcedure
    .input(z.object({ email: emailInput, code: codeInput }))
    .mutation(async ({ ctx, input }) => {
      if (isMockMode()) {
        if (input.code !== "000000") {
          throw invalidLoginError();
        }

        return finishMockLogin(ctx);
      }

      const attempt = await ctx.db.transaction((tx) =>
        verifyLoginCode(tx, {
          email: input.email,
          code: input.code,
          ip: ctx.ip,
          userAgent: ctx.userAgent,
          settings: ctx.settings,
        }),
      );

      if (!attempt.ok) {
        throw invalidLoginError();
      }

      return finishLogin(ctx, attempt.session);
    }),

  me: publicProcedure.query(({ ctx }) => {
    if (!ctx.auth) {
      return null;
    }

    return {
      user: toPublicUser(ctx.auth.user),
      sessionId: ctx.auth.session.id,
    };
  }),

  notificationPreferences: protectedProcedure.query(async ({ ctx }) => {
    return getNotificationPreferences(ctx.db, ctx.auth.user.id);
  }),

  updateNotificationPreferences: protectedProcedure
    .input(z.object({ preferences: notificationPreferencesInput }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateNotificationPreferences(tx, {
          userId: ctx.auth.user.id,
          preferences: input.preferences,
        }),
      );
    }),

  sessions: protectedProcedure.query(async ({ ctx }) => {
    const rows = await listSessions(ctx.db, ctx.auth.user.id, ctx.auth.session.id);

    return rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      userAgent: row.userAgent,
      ip: row.ip,
      current: row.current,
    }));
  }),

  revokeSession: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) => revokeSession(tx, ctx.auth.user.id, input.id));

      if (input.id === ctx.auth.session.id) {
        ctx.clearSessionCookie();
      }

      return { ok: true as const };
    }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db.transaction((tx) => revokeSession(tx, ctx.auth.user.id, ctx.auth.session.id));
    ctx.clearSessionCookie();
    return { ok: true as const };
  }),

  logoutAll: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db.transaction((tx) => revokeAllSessions(tx, ctx.auth.user.id));
    ctx.clearSessionCookie();
    return { ok: true as const };
  }),

  setLocale: publicProcedure
    .input(z.object({ locale: z.enum(["en", "ja"]) }))
    .mutation(async ({ ctx, input }) => {
      const auth = ctx.auth;
      if (auth) {
        await ctx.db.transaction((tx) => setUserLocale(tx, auth.user.id, input.locale));
      }

      return { locale: input.locale };
    }),

  totp: router({
    status: protectedProcedure.query(({ ctx }) => ({
      enabled: ctx.auth.user.totpEnabledAt !== null,
    })),

    setup: protectedProcedure.mutation(async ({ ctx }) => {
      return beginTotpSetup(ctx.db, {
        userId: ctx.auth.user.id,
        email: ctx.auth.user.email,
        appSecret: ctx.settings.appSecret,
      });
    }),

    enable: protectedProcedure
      .input(
        z.object({
          code: z
            .string()
            .trim()
            .regex(/^\d{6}$/),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        await ctx.db.transaction((tx) =>
          enableTotp(tx, {
            userId: ctx.auth.user.id,
            code: input.code,
            appSecret: ctx.settings.appSecret,
          }),
        );
        return { ok: true as const };
      }),

    disable: protectedProcedure
      .input(
        z.object({
          code: z
            .string()
            .trim()
            .regex(/^\d{6}$/),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        await ctx.db.transaction((tx) =>
          disableTotp(tx, {
            userId: ctx.auth.user.id,
            code: input.code,
            appSecret: ctx.settings.appSecret,
          }),
        );
        return { ok: true as const };
      }),

    verifyLogin: publicProcedure
      .input(
        z.object({
          code: z
            .string()
            .trim()
            .regex(/^\d{6}$/),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const pending = ctx.pendingAuth;
        if (!pending) {
          throw new AppError("UNAUTHORIZED", "Sign-in challenge not found");
        }

        const user = await ctx.db.transaction((tx) =>
          verifyTotpLogin(tx, {
            sessionId: pending.session.id,
            code: input.code,
            appSecret: ctx.settings.appSecret,
          }),
        );

        return { ok: true as const, user: toPublicUser(user) };
      }),

    cancelLogin: publicProcedure.mutation(async ({ ctx }) => {
      const pending = ctx.pendingAuth;
      if (pending) {
        await ctx.db.transaction((tx) => revokeSession(tx, pending.user.id, pending.session.id));
      }
      ctx.clearSessionCookie();
      return { ok: true as const };
    }),
  }),
});
