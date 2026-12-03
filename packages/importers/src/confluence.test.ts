import { describe, expect, it } from "vitest";
import { AtlassianClient } from "./atlassian";
import { ConfluenceClient, discoverConfluence } from "./confluence";

function clientWith(responses: Record<string, unknown>) {
  return new ConfluenceClient(
    new AtlassianClient({
      baseUrl: "https://example.atlassian.net",
      email: "admin@example.com",
      apiToken: "token",
      fetch: async (input) => {
        const url = new URL(String(input));
        const key = `${url.pathname}${url.search}`;
        const match = Object.entries(responses).find(([path]) => key.startsWith(path));
        if (!match) {
          return new Response("{}", { status: 404 });
        }
        return new Response(JSON.stringify(match[1]), { status: 200 });
      },
      sleep: async () => undefined,
    }),
  );
}

describe("Confluence discovery", () => {
  it("lists selected spaces and counts pages", async () => {
    const client = clientWith({
      "/wiki/api/v2/spaces": {
        results: [{ id: "s1", key: "DOCS", name: "Docs", status: "current", homepageId: "p1" }],
      },
      "/wiki/api/v2/pages": {
        results: [
          { id: "p1", title: "One", spaceId: "s1", status: "current" },
          { id: "p2", title: "Two", spaceId: "s1", status: "current" },
        ],
      },
    });

    const report = await discoverConfluence(client, { spaceKeys: ["DOCS"] });
    expect(report.totalPages).toBe(2);
    expect(report.spaces[0]).toMatchObject({ key: "DOCS", pageCount: 2, homepageId: "p1" });
    expect(report.warnings).toEqual([]);
  });

  it("reports a missing selected space", async () => {
    const client = clientWith({
      "/wiki/api/v2/spaces": { results: [] },
    });

    const report = await discoverConfluence(client, { spaceKeys: ["MISSING"] });
    expect(report.warnings).toEqual(["Space MISSING was not found or is not accessible"]);
  });
});
