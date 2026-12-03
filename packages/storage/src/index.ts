import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { uuidv7 } from "uuidv7";

export function sha256(buffer: Uint8Array): Uint8Array {
  return new Uint8Array(createHash("sha256").update(buffer).digest());
}

export function contentDisposition(filename: string, mime: string): string {
  const inline =
    (mime.startsWith("image/") && mime !== "image/svg+xml") ||
    mime === "application/pdf" ||
    mime.startsWith("video/");
  const fallback =
    filename
      .replace(/[\r\n"\\]/g, "_")
      .replace(/[^\x20-\x7E]/g, "_")
      .slice(0, 150) || "download";
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${inline ? "inline" : "attachment"}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

/** Local filesystem driver. The storage key is generated in the application, never from a name. */
export class LocalStorage {
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  async store(buffer: Uint8Array): Promise<string> {
    const now = new Date();
    const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${uuidv7()}`;
    const target = path.join(this.root, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, buffer);
    return key;
  }

  async read(key: string): Promise<Uint8Array> {
    return readFile(this.pathFor(key));
  }

  async delete(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true });
  }

  private pathFor(key: string): string {
    const target = path.resolve(this.root, key);
    if (!target.startsWith(`${this.root}${path.sep}`)) {
      throw new Error("Storage key escapes the root");
    }
    return target;
  }
}
