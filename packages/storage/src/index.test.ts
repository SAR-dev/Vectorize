import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contentDisposition, LocalStorage, sha256 } from "./index";

let root: string;
let storage: LocalStorage;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "vectorize-storage-"));
  storage = new LocalStorage(root);
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("LocalStorage", () => {
  it("stores, reads, and deletes random keys", async () => {
    const key = await storage.store(new TextEncoder().encode("日本語"));
    expect(key).toMatch(/^\d{4}\/\d{2}\//);
    expect(new TextDecoder().decode(await storage.read(key))).toBe("日本語");
    await storage.delete(key);
    await expect(storage.read(key)).rejects.toThrow();
  });

  it("rejects keys outside the root", async () => {
    await expect(storage.read("../escape")).rejects.toThrow(/escapes/);
  });

  it("hashes and formats filenames", () => {
    expect(sha256(new TextEncoder().encode("x"))).toHaveLength(32);
    const inline = contentDisposition("設計.pdf", "application/pdf");
    expect(inline).toContain("inline");
    expect(inline).toContain("filename*=UTF-8''");
    expect(inline).not.toMatch(/filename="[^"]*[^\x20-\x7E][^"]*"/);
    expect(() => new Headers({ "Content-Disposition": inline })).not.toThrow();
    expect(contentDisposition("設計.html", "text/html")).toContain("attachment");
    expect(
      () => new Headers({ "Content-Disposition": contentDisposition("a\r\nb.txt", "text/plain") }),
    ).not.toThrow();
  });
});
