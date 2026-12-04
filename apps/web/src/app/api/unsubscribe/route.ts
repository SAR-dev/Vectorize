import { disableEmailNotifications, verifyUnsubscribeToken } from "@app/core";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const userId = verifyUnsubscribeToken(token, getEnv().APP_SECRET);

  if (!userId) {
    return new Response("This unsubscribe link is invalid or expired.", {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const db = getDb();
  await db.transaction((tx) => disableEmailNotifications(tx, userId));

  return new Response(
    "Email notifications are now off. You can turn them back on in Settings → Profile.",
    {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    },
  );
}
