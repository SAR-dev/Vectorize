import type { Database } from "@app/db";

type TransactionCallback = Parameters<Database["transaction"]>[0];
export type Transaction = TransactionCallback extends (tx: infer T) => Promise<unknown> ? T : never;

export async function withTransaction<T>(
  db: Database,
  callback: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(callback);
}
