import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ConfluencePageItem, ConfluenceSource, ConfluenceSpace } from "./confluence";

export type ConfluenceFixture = {
  spaces: ConfluenceSpace[];
  pages: ConfluencePageItem[];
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

  static async load(directory: string): Promise<FixtureConfluenceSource> {
    const spaces = JSON.parse(
      await readFile(path.join(directory, "spaces.json"), "utf8"),
    ) as ConfluenceSpace[];
    const pages = JSON.parse(
      await readFile(path.join(directory, "pages.json"), "utf8"),
    ) as ConfluencePageItem[];

    return new FixtureConfluenceSource({ spaces, pages });
  }
}
