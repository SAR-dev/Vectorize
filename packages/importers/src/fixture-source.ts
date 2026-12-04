import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  ConfluenceAttachment,
  ConfluenceComment,
  ConfluencePageItem,
  ConfluenceSource,
  ConfluenceSpace,
  ConfluenceVersion,
} from "./confluence";

export type ConfluenceFixture = {
  spaces: ConfluenceSpace[];
  pages: ConfluencePageItem[];
  comments: ConfluenceComment[];
  versions: ConfluenceVersion[];
  attachments: Array<ConfluenceAttachment & { contentBase64?: string; pageId: string }>;
  labels?: Array<{ pageId: string; name: string }>;
};

/** Sanitized fixture source for the double-run harness and offline development. */
export class FixtureConfluenceSource implements ConfluenceSource {
  private readonly fixture: ConfluenceFixture;

  constructor(fixture: ConfluenceFixture) {
    this.fixture = fixture;
  }

  async *spaces(input: { keys?: string[] } = {}) {
    const keys = input.keys && input.keys.length > 0 ? new Set(input.keys) : null;
    for (const space of this.fixture.spaces) {
      if (!keys || keys.has(space.key)) {
        yield space;
      }
    }
  }

  async *pages(input: { spaceId: string }) {
    for (const page of this.fixture.pages) {
      if (page.spaceId === input.spaceId) {
        yield page;
      }
    }
  }

  async getPage(input: { pageId: string }) {
    const page = this.fixture.pages.find((candidate) => candidate.id === input.pageId);
    if (!page) {
      throw new Error(`Fixture page ${input.pageId} not found`);
    }
    return page;
  }

  async *comments(input: { pageId: string }) {
    for (const comment of this.fixture.comments) {
      if (comment.pageId === input.pageId) {
        yield comment;
      }
    }
  }

  async *versions(input: { pageId: string }) {
    for (const version of this.fixture.versions) {
      if (version.pageId === input.pageId) {
        yield version;
      }
    }
  }

  async *attachments(input: { pageId: string }) {
    for (const attachment of this.fixture.attachments) {
      if (attachment.pageId === input.pageId) {
        yield attachment;
      }
    }
  }

  async *labels(input: { pageId: string }) {
    for (const label of this.fixture.labels ?? []) {
      if (label.pageId === input.pageId) {
        yield { name: label.name };
      }
    }
  }

  async downloadAttachment(input: {
    attachment: ConfluenceAttachment & { contentBase64?: string };
  }) {
    if (!input.attachment.contentBase64) {
      throw new Error(`Fixture attachment ${input.attachment.id} has no content`);
    }
    return {
      bytes: new Uint8Array(Buffer.from(input.attachment.contentBase64, "base64")),
      contentType: input.attachment.mediaType ?? "application/octet-stream",
    };
  }

  async getVersion(input: { pageId: string; version: number }) {
    const version = this.fixture.versions.find(
      (candidate) => candidate.pageId === input.pageId && candidate.number === input.version,
    );
    if (!version) {
      throw new Error(`Fixture version ${input.pageId}@${input.version} not found`);
    }
    return version;
  }

  static async load(directory: string): Promise<FixtureConfluenceSource> {
    const spaces = JSON.parse(
      await readFile(path.join(directory, "spaces.json"), "utf8"),
    ) as ConfluenceSpace[];
    const pages = JSON.parse(
      await readFile(path.join(directory, "pages.json"), "utf8"),
    ) as ConfluencePageItem[];
    let comments: ConfluenceComment[] = [];
    try {
      comments = JSON.parse(
        await readFile(path.join(directory, "comments.json"), "utf8"),
      ) as ConfluenceComment[];
    } catch {
      comments = [];
    }
    let versions: ConfluenceVersion[] = [];
    try {
      versions = JSON.parse(
        await readFile(path.join(directory, "versions.json"), "utf8"),
      ) as ConfluenceVersion[];
    } catch {
      versions = [];
    }
    let attachments: Array<ConfluenceAttachment & { contentBase64?: string; pageId: string }> = [];
    try {
      attachments = JSON.parse(
        await readFile(path.join(directory, "attachments.json"), "utf8"),
      ) as Array<ConfluenceAttachment & { contentBase64?: string; pageId: string }>;
    } catch {
      attachments = [];
    }
    let labels: Array<{ pageId: string; name: string }> = [];
    try {
      labels = JSON.parse(await readFile(path.join(directory, "labels.json"), "utf8")) as Array<{
        pageId: string;
        name: string;
      }>;
    } catch {
      labels = [];
    }

    return new FixtureConfluenceSource({ spaces, pages, comments, versions, attachments, labels });
  }
}
