import { listProjects } from "@app/core";
import postgres from "postgres";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { isMockMode } from "@/server/mock-db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

type WorkspaceEvent = {
  projectId?: unknown;
  runId?: unknown;
  type?: unknown;
  issueId?: unknown;
};

export async function GET(request: Request) {
  const auth = await getSessionAuth();

  if (!auth) {
    return new Response("Unauthorized", { status: 401 });
  }

  const projects = await listProjects(getDb(), {
    userId: auth.user.id,
    isInstanceAdmin: auth.user.isAdmin,
    includeStats: false,
  });
  const visibleProjects = new Set(projects.map((project) => project.id));

  if (isMockMode()) {
    return mockEventStream(request, projects[0]?.id ?? null);
  }
  const sql = postgres(getEnv().DATABASE_URL, { max: 1, onnotice: () => undefined });
  const encoder = new TextEncoder();
  let closed = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (chunk: string) => {
        if (!closed) {
          controller.enqueue(encoder.encode(chunk));
        }
      };

      send("retry: 3000\n\n");

      await sql.listen("vectorize_events", (payload) => {
        try {
          const event = JSON.parse(payload) as WorkspaceEvent;
          if (typeof event.projectId === "string" && visibleProjects.has(event.projectId)) {
            send(`event: project\ndata: ${payload}\n\n`);
          } else if (
            event.type === "import" &&
            auth.user.isAdmin &&
            typeof event.runId === "string"
          ) {
            send(`event: import\ndata: ${payload}\n\n`);
          }
        } catch {
          // Ignore malformed notifications; the next valid event still arrives.
        }
      });

      heartbeat = setInterval(() => send(": ping\n\n"), 25_000);

      const close = () => {
        if (closed) {
          return;
        }
        closed = true;
        if (heartbeat) {
          clearInterval(heartbeat);
        }
        void sql.end().catch(() => undefined);
        try {
          controller.close();
        } catch {
          // The client may already have closed the stream.
        }
      };

      request.signal.addEventListener("abort", close);
    },
    cancel() {
      closed = true;
      if (heartbeat) {
        clearInterval(heartbeat);
      }
      void sql.end().catch(() => undefined);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

/** Keeps the event stream shape real without a LISTEN connection in mock mode. */
function mockEventStream(request: Request, projectId: string | null): Response {
  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        if (!closed) {
          controller.enqueue(encoder.encode(chunk));
        }
      };

      const close = () => {
        if (closed) {
          return;
        }
        closed = true;
        if (heartbeat) {
          clearInterval(heartbeat);
        }
        try {
          controller.close();
        } catch {
          // The client may already have closed the stream.
        }
      };

      send("retry: 3000\n\n");
      if (projectId) {
        send(
          `event: project\ndata: ${JSON.stringify({
            type: "project",
            projectId,
            source: "mock",
          })}\n\n`,
        );
      }

      heartbeat = setInterval(() => send(": ping\n\n"), 25_000);
      request.signal.addEventListener("abort", close);
    },
    cancel() {
      closed = true;
      if (heartbeat) {
        clearInterval(heartbeat);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
