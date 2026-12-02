import { createDatabase, loadRootEnv, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { uuidv7 } from "uuidv7";

const COMMANDS = ["db:migrate", "admin:create --email <email>", "worker", "help"] as const;

function printHelp(): void {
  console.log("Usage: pnpm app <command>");
  for (const command of COMMANDS) {
    console.log(`  ${command}`);
  }
}

function databaseUrl(): string {
  loadRootEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required");
  }
  return url;
}

async function migrate(): Promise<void> {
  await runMigrations(databaseUrl());
  console.log("Migrations applied");
}

async function createAdmin(email: string): Promise<void> {
  const { db, sql } = createDatabase(databaseUrl(), { max: 1 });

  try {
    const [user] = await db
      .insert(users)
      .values({
        id: uuidv7(),
        email,
        name: email.split("@")[0] ?? "Admin",
        isAdmin: true,
        status: "active",
      })
      .onConflictDoUpdate({
        target: users.email,
        set: { isAdmin: true, status: "active" },
      })
      .returning();

    if (!user) {
      throw new Error("Could not create the admin user");
    }

    console.log(`Admin ready: ${user.email}`);
  } finally {
    await sql.end();
  }
}

async function startWorker(): Promise<void> {
  console.log("Worker started. pg-boss wiring arrives with the background-job tasks.");
  await new Promise<void>((resolve) => {
    const shutdown = (): void => {
      process.off("SIGINT", shutdown);
      process.off("SIGTERM", shutdown);
      resolve();
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case "db:migrate":
      await migrate();
      break;
    case "admin:create": {
      const emailIndex = args.indexOf("--email");
      const email = emailIndex >= 0 ? args[emailIndex + 1] : undefined;
      if (!email) {
        throw new Error("admin:create requires --email");
      }
      await createAdmin(email);
      break;
    }
    case "worker":
      await startWorker();
      break;
    case undefined:
    case "help":
      printHelp();
      break;
    default:
      printHelp();
      process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
