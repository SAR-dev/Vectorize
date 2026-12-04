import type { ZodType } from "zod";

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export type AtlassianClientOptions = {
  baseUrl: string;
  email: string;
  apiToken: string;
  fetch?: FetchLike;
  apiBasePath?: string;
  maxRetries?: number;
  timeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
};

export type ConfluencePage<T> = {
  results: T[];
  _links?: {
    next?: string;
  };
};

export class AtlassianError extends Error {
  readonly status: number | null;
  readonly retryAfterMs: number | null;

  constructor(message: string, status: number | null = null, retryAfterMs: number | null = null) {
    super(message);
    this.name = "AtlassianError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const seconds = Number(value);
  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }

  const date = Date.parse(value);
  if (Number.isNaN(date)) {
    return null;
  }

  return Math.max(0, date - Date.now());
}

function retryable(status: number): boolean {
  return status === 429 || status >= 500;
}

/**
 * Shared Atlassian transport. v1 uses the Confluence surface; the same client will carry the Jira
 * surface post-v1. Credentials stay in memory and are never logged.
 */
export class AtlassianClient {
  private readonly baseUrl: string;
  private readonly apiBasePath: string;
  private readonly authorization: string;
  private readonly fetchImpl: FetchLike;
  private readonly maxRetries: number;
  private readonly timeoutMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly random: () => number;

  constructor(options: AtlassianClientOptions) {
    if (!options.baseUrl.startsWith("https://")) {
      throw new AtlassianError("Atlassian base URL must use HTTPS");
    }

    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiBasePath = options.apiBasePath ?? "/wiki/api/v2";
    this.authorization = `Basic ${Buffer.from(`${options.email}:${options.apiToken}`).toString(
      "base64",
    )}`;
    this.fetchImpl = options.fetch ?? fetch;
    this.maxRetries = options.maxRetries ?? 5;
    this.timeoutMs = options.timeoutMs ?? 60_000;
    this.sleep = options.sleep ?? defaultSleep;
    this.random = options.random ?? Math.random;
  }

  private resolve(pathOrUrl: string, query?: Record<string, string | number | undefined>): URL {
    const base = new URL(this.baseUrl);
    const siteRelative =
      pathOrUrl.startsWith("/wiki/") ||
      pathOrUrl.startsWith("/rest/") ||
      pathOrUrl.startsWith(this.apiBasePath);
    const path = pathOrUrl.startsWith("http")
      ? pathOrUrl
      : siteRelative
        ? pathOrUrl
        : `${this.apiBasePath}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
    const url = new URL(path, `${this.baseUrl}/`);

    if (url.origin !== base.origin) {
      throw new AtlassianError("Atlassian pagination returned a different origin");
    }

    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    return url;
  }

  async request<T>(
    pathOrUrl: string,
    schema: ZodType<T>,
    options: {
      method?: string;
      query?: Record<string, string | number | undefined>;
      body?: unknown;
      signal?: AbortSignal;
      maxRetries?: number;
    } = {},
  ): Promise<T> {
    const url = this.resolve(pathOrUrl, options.query);
    const maxRetries = options.maxRetries ?? this.maxRetries;
    let attempt = 0;

    for (;;) {
      if (options.signal?.aborted) {
        throw new AtlassianError("Atlassian request cancelled");
      }

      const timeout = AbortSignal.timeout(this.timeoutMs);
      const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

      let response: Response;
      try {
        response = await this.fetchImpl(url, {
          method: options.method ?? "GET",
          headers: {
            Accept: "application/json",
            Authorization: this.authorization,
            ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
          },
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
          signal,
          redirect: "follow",
        });
      } catch (error) {
        if (options.signal?.aborted) {
          throw new AtlassianError("Atlassian request cancelled");
        }
        if (attempt < maxRetries) {
          await this.sleep(this.backoff(attempt, null));
          attempt += 1;
          continue;
        }
        throw new AtlassianError(
          error instanceof Error
            ? `Atlassian request failed: ${error.message}`
            : "Atlassian request failed",
        );
      }

      if (response.ok) {
        const payload = (await response.json()) as unknown;
        return schema.parse(payload);
      }

      if (retryable(response.status) && attempt < maxRetries) {
        const retryAfter = parseRetryAfter(response.headers.get("retry-after"));
        await this.sleep(this.backoff(attempt, retryAfter));
        attempt += 1;
        continue;
      }

      throw new AtlassianError(
        `Atlassian request failed with status ${response.status}`,
        response.status,
        parseRetryAfter(response.headers.get("retry-after")),
      );
    }
  }

  async download(
    pathOrUrl: string,
    options: { signal?: AbortSignal; maxRetries?: number } = {},
  ): Promise<{ bytes: Uint8Array; contentType: string }> {
    const url = this.resolve(pathOrUrl);
    const maxRetries = options.maxRetries ?? this.maxRetries;
    let attempt = 0;

    for (;;) {
      if (options.signal?.aborted) {
        throw new AtlassianError("Atlassian request cancelled");
      }

      const timeout = AbortSignal.timeout(this.timeoutMs);
      const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
      let response: Response;

      try {
        response = await this.fetchImpl(url, {
          headers: { Authorization: this.authorization },
          signal,
          redirect: "follow",
        });
      } catch (error) {
        if (options.signal?.aborted) {
          throw new AtlassianError("Atlassian request cancelled");
        }
        if (attempt < maxRetries) {
          await this.sleep(this.backoff(attempt, null));
          attempt += 1;
          continue;
        }
        throw new AtlassianError(
          error instanceof Error
            ? `Atlassian download failed: ${error.message}`
            : "Atlassian download failed",
        );
      }

      if (response.ok) {
        return {
          bytes: new Uint8Array(await response.arrayBuffer()),
          contentType: response.headers.get("content-type") ?? "application/octet-stream",
        };
      }

      if (retryable(response.status) && attempt < maxRetries) {
        await this.sleep(
          this.backoff(attempt, parseRetryAfter(response.headers.get("retry-after"))),
        );
        attempt += 1;
        continue;
      }

      throw new AtlassianError(
        `Atlassian download failed with status ${response.status}`,
        response.status,
      );
    }
  }

  async *paginate<T>(
    pathOrUrl: string,
    pageSchema: ZodType<ConfluencePage<T>>,
    options: {
      query?: Record<string, string | number | undefined>;
      signal?: AbortSignal;
      limit?: number;
    } = {},
  ): AsyncGenerator<T[]> {
    let next: string | null = pathOrUrl;

    while (next) {
      const page: ConfluencePage<T> = await this.request(next, pageSchema, {
        query: next === pathOrUrl ? { ...options.query, limit: options.limit } : undefined,
        signal: options.signal,
      });
      yield page.results;
      next = page._links?.next ?? null;
    }
  }

  private backoff(attempt: number, retryAfterMs: number | null): number {
    if (retryAfterMs !== null) {
      return Math.min(retryAfterMs, 60_000);
    }

    const exponential = Math.min(500 * 2 ** attempt, 30_000);
    return Math.round(exponential * (0.5 + this.random() * 0.5));
  }
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
  signal?: AbortSignal,
): Promise<R[]> {
  const concurrency = Math.max(1, Math.floor(limit));
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    for (;;) {
      if (signal?.aborted) {
        throw new AtlassianError("Atlassian request cancelled");
      }

      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) {
        return;
      }

      const item = items[index];
      if (item !== undefined) {
        results[index] = await fn(item, index);
      }
    }
  });

  await Promise.all(workers);
  return results;
}
