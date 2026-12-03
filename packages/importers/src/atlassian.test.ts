import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AtlassianClient, AtlassianError, type FetchLike, mapWithConcurrency } from "./atlassian";

const base = "https://example.atlassian.net";
const responseSchema = z.object({ id: z.string() });

function makeClient(
  fetchImpl: FetchLike,
  overrides: Partial<ConstructorParameters<typeof AtlassianClient>[0]> = {},
) {
  return new AtlassianClient({
    baseUrl: base,
    email: "admin@example.com",
    apiToken: "token",
    fetch: fetchImpl,
    sleep: async () => undefined,
    random: () => 0.5,
    ...overrides,
  });
}

describe("AtlassianClient", () => {
  it("sends basic auth and resolves the Confluence base path", async () => {
    let capturedUrl = "";
    let capturedAuth = "";
    const client = makeClient(async (input, init) => {
      capturedUrl = String(input);
      capturedAuth = new Headers(init?.headers).get("authorization") ?? "";
      return new Response(JSON.stringify({ id: "page-1" }), { status: 200 });
    });

    await expect(
      client.request("/pages/1", responseSchema, { query: { limit: 10 } }),
    ).resolves.toEqual({
      id: "page-1",
    });
    expect(capturedUrl).toBe("https://example.atlassian.net/wiki/api/v2/pages/1?limit=10");
    expect(capturedAuth).toBe(`Basic ${Buffer.from("admin@example.com:token").toString("base64")}`);
  });

  it("retries 429 with Retry-After and then succeeds", async () => {
    let calls = 0;
    const client = makeClient(async () => {
      calls += 1;
      if (calls === 1) {
        return new Response("", { status: 429, headers: { "retry-after": "0" } });
      }
      return new Response(JSON.stringify({ id: "ok" }), { status: 200 });
    });

    await expect(client.request("/pages/1", responseSchema)).resolves.toEqual({ id: "ok" });
    expect(calls).toBe(2);
  });

  it("does not retry authentication failures", async () => {
    let calls = 0;
    const client = makeClient(async () => {
      calls += 1;
      return new Response("", { status: 401 });
    });

    await expect(client.request("/pages/1", responseSchema)).rejects.toMatchObject({
      status: 401,
    });
    expect(calls).toBe(1);
  });

  it("rejects a pagination next link on another origin", async () => {
    const client = makeClient(async () => new Response("{}", { status: 200 }));
    await expect(
      client.request("https://evil.example/page", responseSchema),
    ).rejects.toBeInstanceOf(AtlassianError);
  });

  it("paginates through _links.next without double-prefixing the API path", async () => {
    const pages = [
      { results: [{ id: "1" }], _links: { next: "/wiki/api/v2/pages?cursor=two" } },
      { results: [{ id: "2" }] },
    ];
    const requested: string[] = [];
    let call = 0;
    const client = makeClient(async (input) => {
      requested.push(String(input));
      const page = pages[call];
      call += 1;
      return new Response(JSON.stringify(page), { status: 200 });
    });
    const pageSchema = z.object({
      results: z.array(responseSchema),
      _links: z.object({ next: z.string().optional() }).optional(),
    });

    const results: string[] = [];
    for await (const page of client.paginate("/pages", pageSchema, { limit: 1 })) {
      results.push(...page.map((item) => item.id));
    }
    expect(results).toEqual(["1", "2"]);
    expect(requested[1]).toBe("https://example.atlassian.net/wiki/api/v2/pages?cursor=two");
    expect(requested[1]).not.toContain("/wiki/api/v2/wiki/");
  });

  it("bounds concurrency and preserves result order", async () => {
    let active = 0;
    let maxActive = 0;
    const results = await mapWithConcurrency([1, 2, 3, 4, 5, 6], 2, async (value) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return value * 2;
    });

    expect(maxActive).toBeLessThanOrEqual(2);
    expect(results).toEqual([2, 4, 6, 8, 10, 12]);
  });

  it("refuses plain HTTP", () => {
    expect(
      () =>
        new AtlassianClient({
          baseUrl: "http://example.atlassian.net",
          email: "admin@example.com",
          apiToken: "token",
        }),
    ).toThrow(/HTTPS/);
  });
});
