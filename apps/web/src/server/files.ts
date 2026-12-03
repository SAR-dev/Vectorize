import { contentDisposition, LocalStorage, sha256 } from "@app/storage";
import { getEnv } from "./env";

let storage: LocalStorage | null = null;

function getStorage(): LocalStorage {
  storage ??= new LocalStorage(getEnv().STORAGE_LOCAL_PATH);
  return storage;
}

export async function storeBuffer(buffer: Uint8Array): Promise<string> {
  return getStorage().store(buffer);
}

export async function readStoredBuffer(key: string): Promise<Uint8Array> {
  return getStorage().read(key);
}

export { contentDisposition, sha256 };
