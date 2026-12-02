import { eq } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { createDatabase } from "./client";
import { loadRootEnv } from "./load-env";
import { memberships, projects, statuses, transitions, users } from "./schema";

async function seed(): Promise<void> {
  loadRootEnv();

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const { db, sql } = createDatabase(databaseUrl, { max: 1 });

  try {
    const email = process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";
    const name = email.split("@")[0] ?? "Admin";

    const [admin] = await db
      .insert(users)
      .values({
        id: uuidv7(),
        email,
        name,
        isAdmin: true,
        status: "active",
        locale: process.env.DEFAULT_LOCALE === "ja" ? "ja" : "en",
      })
      .onConflictDoNothing({ target: users.email })
      .returning();

    const existingAdmin =
      admin ?? (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];

    if (!existingAdmin) {
      throw new Error("Could not create or find the initial admin user");
    }

    const existingProject = (
      await db.select({ id: projects.id }).from(projects).where(eq(projects.key, "DEMO")).limit(1)
    )[0];

    if (!existingProject) {
      await db.transaction(async (tx) => {
        const projectId = uuidv7();
        const todoId = uuidv7();
        const inProgressId = uuidv7();
        const doneId = uuidv7();

        await tx.insert(projects).values({
          id: projectId,
          key: "DEMO",
          name: "Demo project",
          description: "Seed data for local development",
          defaultRole: "editor",
        });

        await tx.insert(statuses).values([
          {
            id: todoId,
            projectId,
            name: "To Do",
            category: "todo",
            position: 0,
            isInitial: true,
          },
          {
            id: inProgressId,
            projectId,
            name: "In Progress",
            category: "in_progress",
            position: 1,
          },
          { id: doneId, projectId, name: "Done", category: "done", position: 2 },
        ]);

        await tx.insert(transitions).values(
          [todoId, inProgressId, doneId].map((toStatusId) => ({
            id: uuidv7(),
            projectId,
            name: null,
            fromStatusId: null,
            toStatusId,
          })),
        );

        await tx.insert(memberships).values({
          id: uuidv7(),
          userId: existingAdmin.id,
          resourceType: "project",
          resourceId: projectId,
          role: "admin",
        });
      });
    }

    console.log(`Seeded admin ${existingAdmin.email}`);
    console.log("Demo project: DEMO");
  } finally {
    await sql.end();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
