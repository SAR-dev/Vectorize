import { z } from "zod";
import { AtlassianClient, type FetchLike } from "./atlassian";

const categorySchema = z.object({
  key: z.string(),
  name: z.string().optional(),
});

const statusSchema = z.object({
  id: z.string(),
  name: z.string(),
  statusCategory: categorySchema,
});

const issueTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  subtask: z.boolean().optional(),
  hierarchyLevel: z.number().optional(),
});

const userSchema = z.object({
  accountId: z.string().optional(),
  displayName: z.string().optional(),
  emailAddress: z.string().optional(),
});

const linkSchema = z.object({
  id: z.string(),
  type: z.object({
    name: z.string(),
    inward: z.string().optional(),
    outward: z.string().optional(),
  }),
  inwardIssue: z.object({ id: z.string(), key: z.string() }).optional(),
  outwardIssue: z.object({ id: z.string(), key: z.string() }).optional(),
});

const attachmentSchema = z.object({
  id: z.string(),
  filename: z.string(),
  mimeType: z.string().optional(),
  size: z.number().optional(),
  content: z.string(),
  created: z.string().optional(),
});

const issueSchema = z.object({
  id: z.string(),
  key: z.string(),
  fields: z
    .object({
      summary: z.string(),
      description: z.unknown().optional(),
      status: statusSchema,
      issuetype: issueTypeSchema,
      priority: z.object({ name: z.string() }).optional(),
      assignee: userSchema.nullable().optional(),
      reporter: userSchema.nullable().optional(),
      created: z.string().optional(),
      updated: z.string().optional(),
      labels: z.array(z.string()).optional(),
      components: z.array(z.object({ name: z.string() })).optional(),
      fixVersions: z.array(z.object({ name: z.string() })).optional(),
      versions: z.array(z.object({ name: z.string() })).optional(),
      duedate: z.string().nullable().optional(),
      timeestimate: z.number().nullable().optional(),
      timeoriginalestimate: z.number().nullable().optional(),
      parent: z
        .object({
          id: z.string(),
          key: z.string(),
          fields: z.object({ summary: z.string().optional() }).optional(),
        })
        .optional(),
      issuelinks: z.array(linkSchema).optional(),
      attachment: z.array(attachmentSchema).optional(),
      customfield_10020: z.unknown().optional(),
    })
    .catchall(z.unknown()),
});

const fieldSchema = z.object({
  id: z.string(),
  name: z.string(),
  custom: z.boolean().optional(),
  schema: z
    .object({
      type: z.string(),
      items: z.string().optional(),
      custom: z.string().optional(),
      system: z.string().optional(),
    })
    .optional(),
  allowedValues: z.array(z.unknown()).optional(),
});

const worklogSchema = z.object({
  id: z.string(),
  author: userSchema.optional(),
  started: z.string().optional(),
  timeSpentSeconds: z.number(),
  comment: z.unknown().optional(),
});

const watcherPageSchema = z.object({
  watchers: z.array(userSchema),
  isWatching: z.boolean().optional(),
});

const worklogPageSchema = z.object({
  worklogs: z.array(worklogSchema),
  total: z.number().optional(),
  startAt: z.number().optional(),
  maxResults: z.number().optional(),
});

const commentSchema = z.object({
  id: z.string(),
  author: userSchema.optional(),
  body: z.unknown().optional(),
  created: z.string().optional(),
  updated: z.string().optional(),
});

const projectSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  description: z.string().optional(),
  projectTypeKey: z.string().optional(),
});

const searchSchema = z.object({
  issues: z.array(issueSchema),
  total: z.number().optional(),
  startAt: z.number().optional(),
  maxResults: z.number().optional(),
});

const commentPageSchema = z.object({
  comments: z.array(commentSchema),
  total: z.number().optional(),
  startAt: z.number().optional(),
  maxResults: z.number().optional(),
});

const boardSchema = z.object({
  values: z.array(
    z.object({ id: z.number(), name: z.string().optional(), type: z.string().optional() }),
  ),
});

const sprintSchema = z.object({
  id: z.number(),
  name: z.string(),
  state: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  goal: z.string().optional(),
});

const sprintPageSchema = z.object({
  values: z.array(sprintSchema),
});

const statusPageSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    statuses: z.array(statusSchema),
  }),
);

const issueTypePageSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    subtask: z.boolean().optional(),
    hierarchyLevel: z.number().optional(),
  }),
);

export type JiraStatus = {
  id: string;
  name: string;
  category: "todo" | "in_progress" | "done";
};

export type JiraIssueType = z.infer<typeof issueTypeSchema>;
export type JiraUser = z.infer<typeof userSchema>;
export type JiraAttachment = z.infer<typeof attachmentSchema>;
export type JiraIssue = z.infer<typeof issueSchema>;
export type JiraComment = z.infer<typeof commentSchema>;
export type JiraField = z.infer<typeof fieldSchema>;
export type JiraWorklog = z.infer<typeof worklogSchema>;
export type JiraSprint = z.infer<typeof sprintSchema>;
export type JiraProject = z.infer<typeof projectSchema>;

export type JiraSource = {
  project(projectKey: string, options?: { signal?: AbortSignal }): Promise<JiraProject>;
  statuses(projectKey: string, options?: { signal?: AbortSignal }): Promise<JiraStatus[]>;
  issueTypes(projectKey: string, options?: { signal?: AbortSignal }): Promise<JiraIssueType[]>;
  issues(projectKey: string, options?: { signal?: AbortSignal }): AsyncIterable<JiraIssue[]>;
  comments(issueKey: string, options?: { signal?: AbortSignal }): AsyncIterable<JiraComment[]>;
  worklogs(issueKey: string, options?: { signal?: AbortSignal }): AsyncIterable<JiraWorklog[]>;
  watchers(issueKey: string, options?: { signal?: AbortSignal }): Promise<JiraUser[]>;
  fields(options?: { signal?: AbortSignal }): Promise<JiraField[]>;
  sprints(projectKey: string, options?: { signal?: AbortSignal }): AsyncIterable<JiraSprint>;
  downloadAttachment(
    attachment: JiraAttachment,
    options?: { signal?: AbortSignal },
  ): Promise<{ bytes: Uint8Array; contentType: string }>;
};

function category(value: string): "todo" | "in_progress" | "done" {
  if (value === "done") return "done";
  if (value === "indeterminate") return "in_progress";
  return "todo";
}

export class JiraClient implements JiraSource {
  private readonly client: AtlassianClient;

  constructor(options: {
    baseUrl: string;
    email: string;
    apiToken: string;
    fetch?: FetchLike;
    maxRetries?: number;
  }) {
    this.client = new AtlassianClient({
      baseUrl: options.baseUrl,
      email: options.email,
      apiToken: options.apiToken,
      apiBasePath: "/rest/api/3",
      fetch: options.fetch,
      maxRetries: options.maxRetries,
    });
  }

  project(projectKey: string, options: { signal?: AbortSignal } = {}) {
    return this.client.request(`/project/${encodeURIComponent(projectKey)}`, projectSchema, {
      signal: options.signal,
    });
  }

  async statuses(projectKey: string, options: { signal?: AbortSignal } = {}) {
    const groups = await this.client.request(
      `/project/${encodeURIComponent(projectKey)}/statuses`,
      statusPageSchema,
      { signal: options.signal },
    );
    const map = new Map<string, JiraStatus>();
    for (const group of groups) {
      for (const status of group.statuses) {
        map.set(status.id, {
          id: status.id,
          name: status.name,
          category: category(status.statusCategory.key),
        });
      }
    }
    return [...map.values()];
  }

  async issueTypes(projectKey: string, options: { signal?: AbortSignal } = {}) {
    return this.client.request(
      `/project/${encodeURIComponent(projectKey)}/statuses`,
      issueTypePageSchema,
      { signal: options.signal },
    );
  }

  async *issues(projectKey: string, options: { signal?: AbortSignal } = {}) {
    const fields = [
      "summary",
      "description",
      "status",
      "issuetype",
      "priority",
      "assignee",
      "reporter",
      "created",
      "updated",
      "labels",
      "components",
      "fixVersions",
      "versions",
      "duedate",
      "timeestimate",
      "timeoriginalestimate",
      "parent",
      "issuelinks",
      "attachment",
      "customfield_10020",
    ].join(",");
    let startAt = 0;
    for (;;) {
      const page = await this.client.request("/search", searchSchema, {
        query: {
          jql: `project = "${projectKey.replaceAll('"', "")}" ORDER BY created ASC`,
          fields,
          startAt,
          maxResults: 50,
        },
        signal: options.signal,
      });
      if (page.issues.length === 0) return;
      yield page.issues;
      startAt += page.issues.length;
      if (page.total !== undefined && startAt >= page.total) return;
    }
  }

  async *comments(issueKey: string, options: { signal?: AbortSignal } = {}) {
    let startAt = 0;
    for (;;) {
      const page = await this.client.request(
        `/issue/${encodeURIComponent(issueKey)}/comment`,
        commentPageSchema,
        {
          query: { startAt, maxResults: 50 },
          signal: options.signal,
        },
      );
      if (page.comments.length === 0) return;
      yield page.comments;
      startAt += page.comments.length;
      if (page.total !== undefined && startAt >= page.total) return;
    }
  }

  fields(options: { signal?: AbortSignal } = {}) {
    return this.client.request("/field", z.array(fieldSchema), { signal: options.signal });
  }

  async watchers(issueKey: string, options: { signal?: AbortSignal } = {}) {
    const page = await this.client.request(
      `/issue/${encodeURIComponent(issueKey)}/watchers`,
      watcherPageSchema,
      { signal: options.signal },
    );
    return page.watchers;
  }

  async *worklogs(issueKey: string, options: { signal?: AbortSignal } = {}) {
    let startAt = 0;
    for (;;) {
      const page = await this.client.request(
        `/issue/${encodeURIComponent(issueKey)}/worklog`,
        worklogPageSchema,
        { query: { startAt, maxResults: 50 }, signal: options.signal },
      );
      if (page.worklogs.length === 0) return;
      yield page.worklogs;
      startAt += page.worklogs.length;
      if (page.total !== undefined && startAt >= page.total) return;
    }
  }

  async *sprints(projectKey: string, options: { signal?: AbortSignal } = {}) {
    const boards = await this.client.request("/rest/agile/1.0/board", boardSchema, {
      query: { projectKeyOrId: projectKey },
      signal: options.signal,
    });
    for (const board of boards.values) {
      let startAt = 0;
      for (;;) {
        const page = await this.client.request(
          `/rest/agile/1.0/board/${board.id}/sprint`,
          sprintPageSchema,
          {
            query: { startAt, maxResults: 50 },
            signal: options.signal,
          },
        );
        if (page.values.length === 0) break;
        for (const sprint of page.values) yield sprint;
        startAt += page.values.length;
        if (page.values.length < 50) break;
      }
    }
  }

  downloadAttachment(attachment: JiraAttachment, options: { signal?: AbortSignal } = {}) {
    return this.client.download(attachment.content, options);
  }
}
