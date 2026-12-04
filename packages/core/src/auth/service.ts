import { type Database, loginTokens, sessions, type User, users } from "@app/db";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { AppError } from "../errors";
import { newId } from "../ids";
import { consumeRateLimit } from "../rate-limit";
import type { Transaction } from "../transaction";
import {
  generateLoginCode,
  generateLoginToken,
  generateSessionToken,
  hashLoginCode,
  hashToken,
  loginTokenExpiry,
  MAX_CODE_ATTEMPTS,
  sessionExpiry,
  verifyLoginCode as verifyCodeHash,
} from "./tokens";

export const SESSION_COOKIE_NAME = "__Host-sid";
export const SESSION_LAST_SEEN_WRITE_MS = 10 * 60_000;

export type AuthSettings = {
  appUrl: string;
  appSecret: string;
  initialAdminEmail?: string | null;
  allowedEmailDomains: string[];
  loginTokenTtlMinutes: number;
  sessionTtlDays: number;
};

export type OutgoingEmail = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type SessionResult = {
  token: string;
  expiresAt: Date;
  user: User;
  mfaRequired: boolean;
};

/**
 * Invalid sign-in attempts are returned, not thrown, so attempt counters and token consumption
 * commit before the caller surfaces a generic error.
 */
export type LoginAttempt = { ok: true; session: SessionResult } | { ok: false };

export type LoginCandidate = {
  user: User | null;
  bootstrap: boolean;
  eligible: boolean;
};

export type SessionSummary = {
  id: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  userAgent: string | null;
  ip: string | null;
  current: boolean;
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailDomain(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 0 || at === email.length - 1) {
    return null;
  }

  return email.slice(at + 1).toLowerCase();
}

export function isEmailDomainAllowed(email: string, domains: readonly string[]): boolean {
  const domain = emailDomain(email);
  if (!domain) {
    return false;
  }

  return domains.some((allowed) => allowed.trim().toLowerCase() === domain);
}

export function nameFromEmail(email: string): string {
  const local = email.split("@")[0]?.trim();
  if (!local) {
    return "Member";
  }

  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function invalidLoginError(): AppError {
  return new AppError("BAD_REQUEST", "This sign-in link is invalid or has expired.", {
    reason: "INVALID_LOGIN",
  });
}

/**
 * Decide whether an address may receive a sign-in link. Existing invitees and active users always
 * may; unknown addresses only from an allowed domain or when bootstrapping the first admin.
 */
export async function resolveLoginCandidate(
  tx: Transaction,
  email: string,
  settings: AuthSettings,
): Promise<LoginCandidate> {
  const normalized = normalizeEmail(email);
  const [existing] = await tx.select().from(users).where(eq(users.email, normalized)).limit(1);

  if (existing) {
    return {
      user: existing,
      bootstrap: false,
      eligible: !existing.isPlaceholder && existing.status !== "deactivated",
    };
  }

  const initialAdmin = settings.initialAdminEmail
    ? normalizeEmail(settings.initialAdminEmail)
    : null;

  if (initialAdmin === normalized) {
    const [row] = await tx.select({ count: sql<number>`count(*)::int` }).from(users);
    if ((row?.count ?? 0) === 0) {
      return { user: null, bootstrap: true, eligible: true };
    }
  }

  // New accounts are created only by an admin invitation (or the empty-instance bootstrap).
  return { user: null, bootstrap: false, eligible: false };
}

async function enforceVerifyLimit(tx: Transaction, ip: string | null, now: Date): Promise<void> {
  if (!ip) {
    return;
  }

  await consumeRateLimit(tx, {
    key: `verify:ip:${ip}`,
    limit: 20,
    windowMs: 10 * 60_000,
    now,
  });
}

async function consumeToken(tx: Transaction, id: string, now: Date): Promise<boolean> {
  const [row] = await tx
    .update(loginTokens)
    .set({ consumedAt: now })
    .where(and(eq(loginTokens.id, id), isNull(loginTokens.consumedAt)))
    .returning({ id: loginTokens.id });

  return Boolean(row);
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

function buildLoginEmail(input: {
  to: string;
  link: string;
  code: string;
  name?: string | null;
}): OutgoingEmail {
  const greeting = input.name ? `Hi ${input.name},` : "Hi,";
  const htmlGreeting = escapeHtml(greeting);
  const iconUrl = escapeHtml(new URL("/icons/icon-192.png", input.link).toString());
  const text = [
    greeting,
    "",
    "Use the link below to sign in to Vectorize:",
    input.link,
    "",
    `Or enter this code: ${input.code}`,
    "",
    "This link and code expire shortly and can be used once.",
    "If you did not request this email, you can ignore it.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#f9fafc;padding:32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1a1f2b;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e8f0;border-radius:16px;padding:32px;">
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-collapse:collapse;">
        <tr>
          <td style="padding:0 10px 0 0;">
            <img src="${iconUrl}" width="36" height="36" alt="Vectorize" style="display:block;width:36px;height:36px;border:0;border-radius:9px;" />
          </td>
          <td style="font-size:15px;font-weight:600;color:#1a1f2b;">Vectorize</td>
        </tr>
      </table>
      <p style="margin:0 0 16px;">${htmlGreeting}</p>
      <p style="margin:0 0 24px;">Use the button below to sign in to Vectorize.</p>
      <p style="margin:0 0 24px;">
        <a href="${input.link}" style="display:inline-block;background:#4351c9;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;">Sign in</a>
      </p>
      <p style="margin:0 0 8px;color:#464f63;">Or enter this code:</p>
      <p style="margin:0 0 24px;font-size:24px;letter-spacing:0.2em;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;"><strong>${input.code}</strong></p>
      <p style="margin:0;color:#566076;font-size:13px;">This link and code expire shortly and can be used once. If you did not request this email, you can ignore it.</p>
    </div>
  </body>
</html>`;

  return {
    to: input.to,
    subject: "Sign in to Vectorize",
    text,
    html,
  };
}

/**
 * Issue a new link and code. A row is written even for addresses that may not sign in, so the
 * timing and database work do not reveal whether an account exists. The caller decides whether to
 * deliver the returned email.
 */
export async function requestLogin(
  tx: Transaction,
  input: {
    email: string;
    ip?: string | null;
    settings: AuthSettings;
    now?: Date;
  },
): Promise<{
  token: string;
  code: string;
  link: string;
  email: OutgoingEmail | null;
  eligible: boolean;
}> {
  const email = normalizeEmail(input.email);
  const now = input.now ?? new Date();
  const ip = input.ip ?? null;
  const settings = input.settings;

  await consumeRateLimit(tx, {
    key: `login:email:${email}`,
    limit: 5,
    windowMs: 60 * 60_000,
    now,
  });

  if (ip) {
    await consumeRateLimit(tx, {
      key: `login:ip:${ip}`,
      limit: 30,
      windowMs: 60 * 60_000,
      now,
    });
  }

  const candidate = await resolveLoginCandidate(tx, email, settings);

  // A new request invalidates every earlier unconsumed token for this address.
  await tx
    .update(loginTokens)
    .set({ consumedAt: now })
    .where(and(eq(loginTokens.email, email), isNull(loginTokens.consumedAt)));

  const id = newId();
  const token = generateLoginToken();
  const code = generateLoginCode();

  await tx.insert(loginTokens).values({
    id,
    email,
    tokenHash: hashToken(token),
    codeHash: hashLoginCode(id, code, settings.appSecret),
    expiresAt: loginTokenExpiry(now, settings.loginTokenTtlMinutes),
    ip,
  });

  const link = `${settings.appUrl.replace(/\/+$/, "")}/login/verify?token=${encodeURIComponent(token)}`;

  return {
    token,
    code,
    link,
    eligible: candidate.eligible,
    email: candidate.eligible
      ? buildLoginEmail({
          to: email,
          link,
          code,
          name: candidate.user?.name ?? null,
        })
      : null,
  };
}

/**
 * Read a token without consuming it. The GET confirmation page uses this so mail scanners cannot
 * burn a link before the recipient presses the button.
 */
export async function peekLoginToken(
  db: Database,
  token: string,
  now = new Date(),
): Promise<{ email: string } | null> {
  const [row] = await db
    .select({
      email: loginTokens.email,
      expiresAt: loginTokens.expiresAt,
      consumedAt: loginTokens.consumedAt,
    })
    .from(loginTokens)
    .where(eq(loginTokens.tokenHash, hashToken(token)))
    .limit(1);

  if (!row || row.consumedAt || row.expiresAt.getTime() <= now.getTime()) {
    return null;
  }

  return { email: row.email };
}

async function completeLogin(
  tx: Transaction,
  input: {
    email: string;
    settings: AuthSettings;
    ip: string | null;
    userAgent: string | null;
    now: Date;
  },
): Promise<SessionResult> {
  const email = normalizeEmail(input.email);
  let candidate = await resolveLoginCandidate(tx, email, input.settings);

  if (!candidate.eligible) {
    throw invalidLoginError();
  }

  let user = candidate.user;

  if (!user) {
    // Serialize first-user creation so two simultaneous verifies cannot both become instance admin.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('vectorize:first-user'))`);
    candidate = await resolveLoginCandidate(tx, email, input.settings);

    if (!candidate.eligible) {
      throw invalidLoginError();
    }

    user = candidate.user;

    if (!user) {
      const [created] = await tx
        .insert(users)
        .values({
          id: newId(),
          email,
          name: nameFromEmail(email),
          isAdmin: candidate.bootstrap,
          status: "active",
          lastLoginAt: input.now,
        })
        .returning();

      if (!created) {
        throw new AppError("INTERNAL", "Could not create the user");
      }

      user = created;
    }
  }

  if (!user || user.status === "deactivated" || user.isPlaceholder) {
    throw invalidLoginError();
  }

  const [updated] = await tx
    .update(users)
    .set({ status: "active", lastLoginAt: input.now })
    .where(eq(users.id, user.id))
    .returning();

  user = updated ?? user;

  const token = generateSessionToken();
  const expiresAt = sessionExpiry(input.now, input.settings.sessionTtlDays);

  const mfaRequired = user.totpEnabledAt !== null;

  await tx.insert(sessions).values({
    id: newId(),
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt,
    lastSeenAt: input.now,
    mfaPending: mfaRequired,
    userAgent: input.userAgent,
    ip: input.ip,
  });

  return { token, expiresAt, user, mfaRequired };
}

export async function verifyLoginToken(
  tx: Transaction,
  input: {
    token: string;
    settings: AuthSettings;
    ip?: string | null;
    userAgent?: string | null;
    now?: Date;
  },
): Promise<LoginAttempt> {
  const now = input.now ?? new Date();
  const ip = input.ip ?? null;

  await enforceVerifyLimit(tx, ip, now);

  const [row] = await tx
    .select()
    .from(loginTokens)
    .where(eq(loginTokens.tokenHash, hashToken(input.token)))
    .limit(1);

  if (!row || row.consumedAt || row.expiresAt.getTime() <= now.getTime()) {
    return { ok: false };
  }

  const candidate = await resolveLoginCandidate(tx, row.email, input.settings);
  if (!candidate.eligible) {
    await consumeToken(tx, row.id, now);
    return { ok: false };
  }

  if (!(await consumeToken(tx, row.id, now))) {
    return { ok: false };
  }

  return {
    ok: true,
    session: await completeLogin(tx, {
      email: row.email,
      settings: input.settings,
      ip,
      userAgent: input.userAgent ?? null,
      now,
    }),
  };
}

export async function verifyLoginCode(
  tx: Transaction,
  input: {
    email: string;
    code: string;
    settings: AuthSettings;
    ip?: string | null;
    userAgent?: string | null;
    now?: Date;
  },
): Promise<LoginAttempt> {
  const email = normalizeEmail(input.email);
  const now = input.now ?? new Date();
  const ip = input.ip ?? null;

  await enforceVerifyLimit(tx, ip, now);

  const [row] = await tx
    .select()
    .from(loginTokens)
    .where(
      and(
        eq(loginTokens.email, email),
        isNull(loginTokens.consumedAt),
        gt(loginTokens.expiresAt, now),
      ),
    )
    .orderBy(desc(loginTokens.createdAt))
    .limit(1);

  if (!row) {
    return { ok: false };
  }

  if (row.attempts >= MAX_CODE_ATTEMPTS) {
    await consumeToken(tx, row.id, now);
    return { ok: false };
  }

  if (!verifyCodeHash(row.id, input.code, row.codeHash, input.settings.appSecret)) {
    const attempts = row.attempts + 1;
    await tx
      .update(loginTokens)
      .set({
        attempts,
        ...(attempts >= MAX_CODE_ATTEMPTS ? { consumedAt: now } : {}),
      })
      .where(eq(loginTokens.id, row.id));
    return { ok: false };
  }

  const candidate = await resolveLoginCandidate(tx, row.email, input.settings);
  if (!candidate.eligible) {
    await consumeToken(tx, row.id, now);
    return { ok: false };
  }

  if (!(await consumeToken(tx, row.id, now))) {
    return { ok: false };
  }

  return {
    ok: true,
    session: await completeLogin(tx, {
      email: row.email,
      settings: input.settings,
      ip,
      userAgent: input.userAgent ?? null,
      now,
    }),
  };
}

export async function resolveSession(
  db: Database,
  token: string,
  settings: AuthSettings,
  now = new Date(),
  options: { allowPending?: boolean } = {},
): Promise<{ session: typeof sessions.$inferSelect; user: User } | null> {
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, hashToken(token)))
    .limit(1);

  if (!row) {
    return null;
  }

  if (row.session.expiresAt.getTime() <= now.getTime()) {
    await db.delete(sessions).where(eq(sessions.id, row.session.id));
    return null;
  }

  if (row.user.status === "deactivated" || row.user.isPlaceholder) {
    return null;
  }

  if (row.session.mfaPending && !options.allowPending) {
    return null;
  }

  if (now.getTime() - row.session.lastSeenAt.getTime() > SESSION_LAST_SEEN_WRITE_MS) {
    const [updated] = await db
      .update(sessions)
      .set({
        lastSeenAt: now,
        expiresAt: sessionExpiry(now, settings.sessionTtlDays),
      })
      .where(eq(sessions.id, row.session.id))
      .returning();

    if (updated) {
      return { session: updated, user: row.user };
    }
  }

  return { session: row.session, user: row.user };
}

export async function listSessions(
  db: Database,
  userId: string,
  currentSessionId: string,
  now = new Date(),
): Promise<SessionSummary[]> {
  const rows = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, now)))
    .orderBy(desc(sessions.lastSeenAt));

  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt,
    lastSeenAt: row.lastSeenAt,
    expiresAt: row.expiresAt,
    userAgent: row.userAgent,
    ip: row.ip,
    current: row.id === currentSessionId,
  }));
}

export async function revokeSession(
  tx: Transaction,
  userId: string,
  sessionId: string,
): Promise<void> {
  const [row] = await tx
    .delete(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)))
    .returning({ id: sessions.id });

  if (!row) {
    throw new AppError("NOT_FOUND", "Session not found");
  }
}

export async function revokeAllSessions(tx: Transaction, userId: string): Promise<number> {
  const rows = await tx
    .delete(sessions)
    .where(eq(sessions.userId, userId))
    .returning({ id: sessions.id });

  return rows.length;
}

export async function setUserLocale(
  tx: Transaction,
  userId: string,
  locale: "en" | "ja",
): Promise<void> {
  await tx.update(users).set({ locale }).where(eq(users.id, userId));
}
