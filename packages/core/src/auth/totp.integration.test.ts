import { createDatabase, type Database, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  type AuthSettings,
  beginTotpSetup,
  enableTotp,
  newId,
  requestLogin,
  resolveSession,
  totpCode,
  verifyLoginToken,
  verifyTotpLogin,
} from "../index";

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: ReturnType<typeof createDatabase>["sql"];

const appSecret = "t".repeat(32);

function settings(): AuthSettings {
  return {
    appUrl: "http://localhost:3000",
    appSecret,
    initialAdminEmail: null,
    allowedEmailDomains: ["example.com"],
    loginTokenTtlMinutes: 15,
    sessionTtlDays: 30,
  };
}

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:16-alpine")
    .withDatabase("app")
    .withUsername("app")
    .withPassword("app")
    .start();
  const connection = createDatabase(container.getConnectionUri(), { max: 5 });
  await runMigrations(container.getConnectionUri());
  db = connection.db;
  sql = connection.sql;
}, 180_000);

afterAll(async () => {
  await sql?.end();
  await container?.stop();
});

beforeEach(async () => {
  await sql`truncate table rate_limits, login_tokens, sessions, users cascade`;
});

describe("TOTP login", () => {
  it("requires a second factor before the session becomes usable", async () => {
    const [user] = await db
      .insert(users)
      .values({ id: newId(), email: "totp@example.com", name: "TOTP", status: "active" })
      .returning();
    if (!user) {
      throw new Error("user missing");
    }

    const setup = await beginTotpSetup(db, {
      userId: user.id,
      email: user.email,
      appSecret,
    });
    const enableNow = new Date("2026-01-01T00:00:00.000Z");
    await db.transaction((tx) =>
      enableTotp(tx, {
        userId: user.id,
        code: totpCode(setup.secret, enableNow),
        appSecret,
        now: enableNow,
      }),
    );

    const loginNow = new Date("2026-01-01T00:01:00.000Z");
    const issued = await db.transaction((tx) =>
      requestLogin(tx, {
        email: user.email,
        ip: null,
        settings: settings(),
        now: loginNow,
      }),
    );
    const attempt = await db.transaction((tx) =>
      verifyLoginToken(tx, {
        token: issued.token,
        ip: null,
        settings: settings(),
        now: loginNow,
      }),
    );
    if (!attempt.ok) {
      throw new Error("login failed");
    }
    expect(attempt.session.mfaRequired).toBe(true);

    expect(await resolveSession(db, attempt.session.token, settings(), loginNow)).toBeNull();
    const pending = await resolveSession(db, attempt.session.token, settings(), loginNow, {
      allowPending: true,
    });
    expect(pending?.session.mfaPending).toBe(true);

    const code = totpCode(setup.secret, loginNow);
    await db.transaction((tx) =>
      verifyTotpLogin(tx, {
        sessionId: pending?.session.id ?? "",
        code,
        appSecret,
        now: loginNow,
      }),
    );

    const resolved = await resolveSession(db, attempt.session.token, settings(), loginNow);
    expect(resolved?.user.id).toBe(user.id);

    const replayIssued = await db.transaction((tx) =>
      requestLogin(tx, {
        email: user.email,
        ip: null,
        settings: settings(),
        now: loginNow,
      }),
    );
    const replayAttempt = await db.transaction((tx) =>
      verifyLoginToken(tx, {
        token: replayIssued.token,
        ip: null,
        settings: settings(),
        now: loginNow,
      }),
    );
    if (!replayAttempt.ok) {
      throw new Error("replay login failed");
    }
    const replayPending = await resolveSession(
      db,
      replayAttempt.session.token,
      settings(),
      loginNow,
      {
        allowPending: true,
      },
    );

    await expect(
      db.transaction((tx) =>
        verifyTotpLogin(tx, {
          sessionId: replayPending?.session.id ?? "",
          code,
          appSecret,
          now: loginNow,
        }),
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", reason: "INVALID_TOTP" });
  });
});
