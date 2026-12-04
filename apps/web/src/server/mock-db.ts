import { type Database, type Session, sessions, type User, users } from "@app/db";
import { getEnv } from "./env";

export type MockAuth = {
  user: User;
  session: Session;
};

type MockState = {
  db: Database;
  close: () => Promise<void>;
};

const globalForMock = globalThis as unknown as {
  __vectorizeMock?: MockState;
};

export function isMockMode(): boolean {
  return process.env.MOCK_MODE === "1" || process.env.MOCK_MODE === "true";
}

/** Initialize the in-process PGlite database. Called once from instrumentation. */
export async function initMockDatabase(): Promise<void> {
  if (globalForMock.__vectorizeMock) {
    return;
  }

  const { createMockDatabase } = await import("@app/mock-db");
  const adminEmail = getEnv().INITIAL_ADMIN_EMAIL ?? "admin@example.com";
  const { db, client } = await createMockDatabase(adminEmail);

  globalForMock.__vectorizeMock = {
    db: db as unknown as Database,
    close: () => client.close(),
  };
}

export function getMockDatabase(): Database {
  if (!globalForMock.__vectorizeMock) {
    throw new Error(
      "Mock database is not initialized. Start the app with `pnpm dev:mock` so instrumentation can seed it.",
    );
  }

  return globalForMock.__vectorizeMock.db;
}

export async function getMockAuth(): Promise<MockAuth> {
  const db = getMockDatabase();
  const email = getEnv().INITIAL_ADMIN_EMAIL ?? "admin@example.com";
  const [user] = (await db.select().from(users)).filter(
    (candidate) => candidate.email.toLowerCase() === email.toLowerCase(),
  );

  if (!user) {
    throw new Error(`Mock admin ${email} was not seeded`);
  }

  const [session] = (await db.select().from(sessions)).filter(
    (candidate) => candidate.userId === user.id,
  );

  if (!session) {
    throw new Error(`Mock session for ${email} was not seeded`);
  }

  return { user, session };
}
