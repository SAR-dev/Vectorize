import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { newId } from "@app/core";
import { getEnv } from "./env";

function rootPath(): string {
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), getEnv().STORAGE_LOCAL_PATH);
}

export async function storeBuffer(buffer: Uint8Array): Promise<string> {
  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${newId()}`;
  const target = path.join(/* turbopackIgnore: true */ rootPath(), key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, buffer);
  return key;
}

export async function readStoredBuffer(key: string): Promise<Uint8Array> {
  return readFile(path.join(/* turbopackIgnore: true */ rootPath(), key));
}

export function sha256(buffer: Uint8Array): Uint8Array {
  return new Uint8Array(createHash("sha256").update(buffer).digest());
}

export function contentDisposition(filename: string, mime: string): string {
  const inline =
    (mime.startsWith("image/") && mime !== "image/svg+xml") ||
    mime === "application/pdf" ||
    mime.startsWith("video/");
  const fallback = filename.replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename);
  return `${inline ? "inline" : "attachment"}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
