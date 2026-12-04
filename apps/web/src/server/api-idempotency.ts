import { sql } from "@app/db";
import { getDb } from "./db";

export type IdempotentResponse = { status: number; body: unknown };

function keyFor(request: Request): string | null {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key || key.length > 200) {
    return null;
  }
  return key;
}

export async function readIdempotentResponse(
  request: Request,
  userId: string,
): Promise<IdempotentResponse | null> {
  const key = keyFor(request);
  if (!key) return null;
  const url = new URL(request.url);
  const result = await getDb().execute(sql`
    select response_status as "responseStatus", response_body as "responseBody"
    from api_idempotency_keys
    where user_id = ${userId}::uuid
      and key = ${key}
      and method = ${request.method}
      and path = ${url.pathname}
    limit 1
  `);
  const row = (result as unknown as Array<{ responseStatus: number; responseBody: unknown }>)[0];
  return row ? { status: row.responseStatus, body: row.responseBody } : null;
}

export async function storeIdempotentResponse(
  request: Request,
  userId: string,
  response: IdempotentResponse,
): Promise<void> {
  const key = keyFor(request);
  if (!key) return;
  const url = new URL(request.url);
  await getDb().execute(sql`
    insert into api_idempotency_keys
      (id, user_id, key, method, path, response_status, response_body)
    values
      (${crypto.randomUUID()}::uuid, ${userId}::uuid, ${key}, ${request.method}, ${url.pathname}, ${response.status}, ${JSON.stringify(response.body)}::jsonb)
    on conflict (user_id, key) do nothing
  `);
}
