import { z } from "zod";
import { type AtlassianClient, AtlassianError } from "./atlassian";

const spaceSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  description: z
    .object({
      plain: z.object({ value: z.string() }).optional(),
    })
    .optional(),
  homepageId: z.string().optional(),
  status: z.string().optional(),
});

const commentSchema = z.object({
  id: z.string(),
  pageId: z.string(),
  parentCommentId: z.string().nullable().optional(),
  authorId: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  body: z
    .object({
      storage: z.object({ value: z.string() }).optional(),
      atlas_doc_format: z.object({ value: z.string() }).optional(),
    })
    .optional(),
});

const labelSchema = z.object({
  name: z.string(),
});

const attachmentSchema = z.object({
  id: z.string(),
  title: z.string(),
  mediaType: z.string().optional(),
  fileSize: z.number().optional(),
  authorId: z.string().optional(),
  downloadLink: z.string().optional(),
  _links: z.object({ download: z.string().optional() }).optional(),
});

const versionSchema = z.object({
  pageId: z.string().optional(),
  number: z.number(),
  createdAt: z.string().optional(),
  authorId: z.string().optional(),
  message: z.string().optional(),
  body: z
    .object({
      storage: z.object({ value: z.string() }).optional(),
      atlas_doc_format: z.object({ value: z.string() }).optional(),
    })
    .optional(),
});

const pageSchema = z.object({
  id: z.string(),
  title: z.string(),
  spaceId: z.string(),
  parentId: z.string().nullable().optional(),
  status: z.string().optional(),
  version: z
    .object({
      number: z.number(),
      createdAt: z.string().optional(),
    })
    .optional(),
  body: z
    .object({
      storage: z.object({ value: z.string() }).optional(),
      atlas_doc_format: z.object({ value: z.string() }).optional(),
    })
    .optional(),
  labels: z.array(z.string()).optional(),
  _links: z.object({ webui: z.string().optional() }).optional(),
});

function pageSchemaFor<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    results: z.array(item),
    _links: z.object({ next: z.string().optional() }).optional(),
  });
}

export type ConfluenceSpace = z.infer<typeof spaceSchema>;
export type ConfluencePageItem = z.infer<typeof pageSchema>;
export type ConfluenceComment = z.infer<typeof commentSchema>;
export type ConfluenceVersion = z.infer<typeof versionSchema>;
export type ConfluenceAttachment = z.infer<typeof attachmentSchema>;

export type ConfluenceSource = {
  spaces(input?: { keys?: string[]; signal?: AbortSignal }): AsyncIterable<ConfluenceSpace>;
  pages(input: { spaceId: string; signal?: AbortSignal }): AsyncIterable<ConfluencePageItem>;
  getPage(input: {
    pageId: string;
    bodyFormat?: "storage" | "atlas_doc_format";
    signal?: AbortSignal;
  }): Promise<ConfluencePageItem>;
  comments(input: { pageId: string; signal?: AbortSignal }): AsyncIterable<ConfluenceComment>;
  versions(input: { pageId: string; signal?: AbortSignal }): AsyncIterable<ConfluenceVersion>;
  getVersion(input: {
    pageId: string;
    version: number;
    signal?: AbortSignal;
  }): Promise<ConfluenceVersion>;
  attachments(input: { pageId: string; signal?: AbortSignal }): AsyncIterable<ConfluenceAttachment>;
  labels?(input: { pageId: string; signal?: AbortSignal }): AsyncIterable<{ name: string }>;
  downloadAttachment(input: {
    attachment: ConfluenceAttachment;
    signal?: AbortSignal;
  }): Promise<{ bytes: Uint8Array; contentType: string }>;
};

export type ConfluenceDiscovery = {
  spaces: Array<{
    id: string;
    key: string;
    name: string;
    pageCount: number;
    homepageId: string | null;
  }>;
  totalPages: number;
  warnings: string[];
};

export class ConfluenceClient implements ConfluenceSource {
  private readonly client: AtlassianClient;

  constructor(client: AtlassianClient) {
    this.client = client;
  }

  async *spaces(input: { keys?: string[]; signal?: AbortSignal } = {}) {
    const pageSchema = pageSchemaFor(spaceSchema);

    for await (const page of this.client.paginate("/spaces", pageSchema, {
      query: input.keys && input.keys.length > 0 ? { keys: input.keys.join(",") } : undefined,
      signal: input.signal,
    })) {
      yield* page;
    }
  }

  async *pages(input: { spaceId: string; signal?: AbortSignal }) {
    const pageListSchema = pageSchemaFor(pageSchema);

    for await (const page of this.client.paginate("/pages", pageListSchema, {
      query: { "space-id": input.spaceId },
      signal: input.signal,
    })) {
      yield* page;
    }
  }

  async *versions(input: { pageId: string; signal?: AbortSignal }) {
    const schema = pageSchemaFor(versionSchema);

    for await (const page of this.client.paginate(`/pages/${input.pageId}/versions`, schema, {
      signal: input.signal,
    })) {
      yield* page;
    }
  }

  async *attachments(input: { pageId: string; signal?: AbortSignal }) {
    const schema = pageSchemaFor(attachmentSchema);

    for await (const page of this.client.paginate(`/pages/${input.pageId}/attachments`, schema, {
      signal: input.signal,
    })) {
      yield* page;
    }
  }

  async *labels(input: { pageId: string; signal?: AbortSignal }) {
    const schema = pageSchemaFor(labelSchema);
    try {
      for await (const page of this.client.paginate(`/pages/${input.pageId}/labels`, schema, {
        signal: input.signal,
      })) {
        yield* page;
      }
    } catch (error) {
      if (isAtlassianError(error) && error.status && error.status !== 404) {
        throw error;
      }
      // If labels endpoint is not available, just return nothing (graceful fallback)
    }
  }

  async downloadAttachment(input: { attachment: ConfluenceAttachment; signal?: AbortSignal }) {
    const link = input.attachment._links?.download ?? input.attachment.downloadLink;
    if (!link) {
      throw new AtlassianError("Attachment has no download link");
    }
    return this.client.download(link, { signal: input.signal });
  }

  async getVersion(input: {
    pageId: string;
    version: number;
    signal?: AbortSignal;
  }): Promise<ConfluenceVersion> {
    return this.client.request(`/pages/${input.pageId}/versions/${input.version}`, versionSchema, {
      query: { "body-format": "storage" },
      signal: input.signal,
    });
  }

  async getPage(input: {
    pageId: string;
    bodyFormat?: "storage" | "atlas_doc_format";
    signal?: AbortSignal;
  }): Promise<ConfluencePageItem> {
    return this.client.request(`/pages/${input.pageId}`, pageSchema, {
      query: { "body-format": input.bodyFormat ?? "atlas_doc_format" },
      signal: input.signal,
    });
  }

  async *comments(input: { pageId: string; signal?: AbortSignal }) {
    const schema = pageSchemaFor(commentSchema);

    for await (const page of this.client.paginate(
      `/pages/${input.pageId}/footer-comments`,
      schema,
      {
        query: { "body-format": "storage" },
        signal: input.signal,
      },
    )) {
      yield* page;
    }
  }
}

/**
 * Dry-run discovery. It reads source metadata only; callers may persist the report and run state,
 * but no project/space/page domain rows are written.
 */
export async function discoverConfluence(
  client: ConfluenceSource,
  input: { spaceKeys?: string[]; signal?: AbortSignal } = {},
): Promise<ConfluenceDiscovery> {
  const spaces: ConfluenceDiscovery["spaces"] = [];
  const warnings: string[] = [];
  let totalPages = 0;

  for await (const space of client.spaces({ keys: input.spaceKeys, signal: input.signal })) {
    if (space.status && space.status !== "current") {
      warnings.push(`Space ${space.key} is ${space.status} and may be skipped`);
    }

    let pageCount = 0;
    let archivedPages = 0;
    for await (const page of client.pages({ spaceId: space.id, signal: input.signal })) {
      pageCount += 1;
      if (page.status && page.status !== "current") {
        archivedPages += 1;
      }
    }

    if (archivedPages > 0) {
      warnings.push(
        `${archivedPages} archived/trashed page(s) in ${space.key} will be imported as soft-deleted`,
      );
    }

    totalPages += pageCount;
    spaces.push({
      id: space.id,
      key: space.key,
      name: space.name,
      pageCount,
      homepageId: space.homepageId ?? null,
    });
  }

  if (input.spaceKeys && input.spaceKeys.length > 0) {
    const found = new Set(spaces.map((space) => space.key));
    for (const key of input.spaceKeys) {
      if (!found.has(key)) {
        warnings.push(`Space ${key} was not found or is not accessible`);
      }
    }
  }

  return { spaces, totalPages, warnings };
}

export function isAtlassianError(error: unknown): error is AtlassianError {
  return error instanceof AtlassianError;
}
