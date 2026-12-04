import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const priority = ["lowest", "low", "medium", "high", "highest"];

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const errorResponse = {
    description: "Error",
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/Error" },
      },
    },
  };

  const spec = {
    openapi: "3.0.3",
    info: {
      title: "Vectorize API",
      version: "1.0.0",
      description:
        "Bearer-token REST API. Tokens inherit the permissions of the user who created them. Write endpoints are rate limited to 60 requests per minute per user.",
    },
    servers: [{ url: `${origin}/api/v1` }],
    security: [{ bearerAuth: [] }],
    tags: [{ name: "Projects" }, { name: "Issues" }, { name: "Comments" }, { name: "Transitions" }],
    paths: {
      "/projects": {
        get: {
          tags: ["Projects"],
          summary: "List visible projects",
          responses: {
            "200": {
              description: "Projects",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      projects: {
                        type: "array",
                        items: { $ref: "#/components/schemas/ProjectSummary" },
                      },
                    },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/projects/{key}": {
        get: {
          tags: ["Projects"],
          summary: "Project metadata",
          parameters: [{ $ref: "#/components/parameters/ProjectKey" }],
          responses: {
            "200": {
              description:
                "Project metadata including statuses, issue types, labels, members, fields, and security levels",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ProjectMetadata" },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/issues": {
        get: {
          tags: ["Issues"],
          summary: "List project issues",
          parameters: [
            { $ref: "#/components/parameters/ProjectKeyQuery" },
            { name: "q", in: "query", schema: { type: "string" } },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
            },
          ],
          responses: {
            "200": {
              description: "Issues",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      issues: {
                        type: "array",
                        items: { $ref: "#/components/schemas/IssueSummary" },
                      },
                      nextCursor: { type: "object", nullable: true },
                    },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
        post: {
          tags: ["Issues"],
          summary: "Create an issue",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateIssue" },
              },
            },
          },
          responses: {
            "201": {
              description: "Created issue",
              headers: {
                Location: { schema: { type: "string" } },
              },
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { issue: { $ref: "#/components/schemas/Issue" } },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/issues/{key}": {
        parameters: [{ $ref: "#/components/parameters/IssueKey" }],
        get: {
          tags: ["Issues"],
          summary: "Get an issue",
          responses: {
            "200": {
              description: "Issue",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { issue: { $ref: "#/components/schemas/Issue" } },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
        patch: {
          tags: ["Issues"],
          summary: "Update an issue",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateIssue" },
              },
            },
          },
          responses: {
            "200": {
              description: "Updated issue",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { issue: { $ref: "#/components/schemas/Issue" } },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/issues/{key}/comments": {
        parameters: [{ $ref: "#/components/parameters/IssueKey" }],
        get: {
          tags: ["Comments"],
          summary: "List issue comments",
          responses: {
            "200": {
              description: "Comments",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      comments: {
                        type: "array",
                        items: { $ref: "#/components/schemas/Comment" },
                      },
                    },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
        post: {
          tags: ["Comments"],
          summary: "Add a comment",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["body"],
                  properties: {
                    body: { type: "string", maxLength: 10000 },
                    parentCommentId: { type: "string", format: "uuid", nullable: true },
                  },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Created comment",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { comment: { $ref: "#/components/schemas/Comment" } },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/issues/{key}/transitions": {
        parameters: [{ $ref: "#/components/parameters/IssueKey" }],
        post: {
          tags: ["Transitions"],
          summary: "Move an issue to another status",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string" },
                    statusId: { type: "string", format: "uuid" },
                    comment: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Transition result",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      status: { $ref: "#/components/schemas/Status" },
                      resolvedAt: { type: "string", format: "date-time", nullable: true },
                      version: { type: "integer" },
                    },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/issues/bulk": {
        post: {
          tags: ["Issues"],
          summary: "Bulk update issues in one project",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["issues"],
                  properties: {
                    issues: { type: "array", items: { type: "string" }, maxItems: 200 },
                    status: { type: "string" },
                    statusId: { type: "string", format: "uuid" },
                    assignee: { type: "string", format: "email", nullable: true },
                    priority: { type: "string", enum: priority },
                    sprintId: { type: "string", format: "uuid", nullable: true },
                    delete: { type: "boolean" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Bulk result",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { updated: { type: "integer" } },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/issues/{key}/attachments": {
        parameters: [{ $ref: "#/components/parameters/IssueKey" }],
        get: {
          tags: ["Issues"],
          summary: "List issue attachments",
          responses: {
            "200": {
              description: "Attachments",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      attachments: { type: "array", items: { type: "object" } },
                    },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
        post: {
          tags: ["Issues"],
          summary: "Upload an issue attachment",
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  required: ["file"],
                  properties: { file: { type: "string", format: "binary" } },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Attachment",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { attachment: { type: "object" } },
                  },
                },
              },
            },
            default: errorResponse,
          },
        },
      },
      "/attachments/{id}": {
        get: {
          tags: ["Issues"],
          summary: "Download an issue attachment",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          responses: {
            "200": { description: "Attachment bytes" },
            default: errorResponse,
          },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "Personal token created at Settings → Profile → API tokens.",
        },
      },
      parameters: {
        ProjectKey: {
          name: "key",
          in: "path",
          required: true,
          schema: { type: "string", example: "DEMO" },
        },
        ProjectKeyQuery: {
          name: "project",
          in: "query",
          required: true,
          schema: { type: "string", example: "DEMO" },
        },
        IssueKey: {
          name: "key",
          in: "path",
          required: true,
          schema: { type: "string", example: "DEMO-12" },
        },
      },
      schemas: {
        Error: {
          type: "object",
          required: ["error"],
          properties: {
            error: {
              type: "object",
              required: ["code", "message"],
              properties: {
                code: {
                  type: "string",
                  enum: [
                    "BAD_REQUEST",
                    "UNAUTHORIZED",
                    "FORBIDDEN",
                    "NOT_FOUND",
                    "CONFLICT",
                    "RATE_LIMITED",
                    "INTERNAL",
                  ],
                },
                message: { type: "string" },
                reason: { type: "string" },
              },
            },
          },
        },
        ProjectSummary: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            key: { type: "string" },
            name: { type: "string" },
            description: { type: "string", nullable: true },
            role: { type: "string", nullable: true },
            defaultRole: { type: "string", nullable: true },
            url: { type: "string", format: "uri" },
          },
        },
        ProjectMetadata: {
          type: "object",
          properties: {
            project: { $ref: "#/components/schemas/ProjectSummary" },
            statuses: { type: "array", items: { $ref: "#/components/schemas/Status" } },
            issueTypes: { type: "array", items: { type: "object" } },
            labels: { type: "array", items: { type: "object" } },
            members: { type: "array", items: { type: "object" } },
            fields: { type: "array", items: { type: "object" } },
            securityLevels: { type: "array", items: { type: "object" } },
          },
        },
        Status: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string" },
            category: { type: "string", enum: ["todo", "in_progress", "done"] },
          },
        },
        IssueSummary: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            key: { type: "string" },
            summary: { type: "string" },
            type: { type: "string" },
            status: { type: "string" },
            statusCategory: { type: "string" },
            assignee: { type: "object", nullable: true },
            priority: { type: "string", enum: priority },
            estimate: { type: "string", nullable: true },
            dueDate: { type: "string", nullable: true },
            labels: { type: "array", items: { type: "object" } },
            updatedAt: { type: "string", format: "date-time" },
            url: { type: "string", format: "uri" },
          },
        },
        Issue: {
          allOf: [
            { $ref: "#/components/schemas/IssueSummary" },
            {
              type: "object",
              properties: {
                description: { type: "string" },
                project: { type: "object" },
                issueType: { type: "object" },
                reporter: { type: "object", nullable: true },
                startDate: { type: "string", nullable: true },
                parent: { type: "object", nullable: true },
                securityLevel: { type: "object", nullable: true },
                fieldValues: { type: "array", items: { type: "object" } },
                version: { type: "integer" },
                createdAt: { type: "string", format: "date-time" },
              },
            },
          ],
        },
        CreateIssue: {
          type: "object",
          required: ["project", "summary"],
          properties: {
            project: { type: "string", example: "DEMO" },
            summary: { type: "string", maxLength: 255 },
            description: { type: "string" },
            type: { type: "string", enum: ["epic", "story", "task", "bug", "subtask"] },
            issueType: { type: "string", description: "Project issue-type key or name" },
            priority: { type: "string", enum: priority },
            status: { type: "string", description: "Project status name" },
            assignee: { type: "string", format: "email", nullable: true },
            estimate: { oneOf: [{ type: "string" }, { type: "number" }], nullable: true },
            startDate: { type: "string", format: "date", nullable: true },
            dueDate: { type: "string", format: "date", nullable: true },
            parent: { type: "string", nullable: true, example: "DEMO-1" },
            labels: { type: "array", items: { type: "string" } },
            fields: {
              type: "object",
              additionalProperties: true,
              description: "Custom field values keyed by field key",
            },
          },
        },
        UpdateIssue: {
          type: "object",
          properties: {
            summary: { type: "string", maxLength: 255 },
            description: { type: "string", nullable: true },
            priority: { type: "string", enum: priority },
            assignee: { type: "string", format: "email", nullable: true },
            estimate: { oneOf: [{ type: "string" }, { type: "number" }], nullable: true },
            startDate: { type: "string", format: "date", nullable: true },
            dueDate: { type: "string", format: "date", nullable: true },
            labels: { type: "array", items: { type: "string" } },
            fields: { type: "object", additionalProperties: true },
            securityLevel: { type: "string", nullable: true },
            version: { type: "integer", description: "Optional optimistic-lock version" },
          },
        },
        Comment: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            parentCommentId: { type: "string", nullable: true },
            author: { type: "object" },
            body: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            deletedAt: { type: "string", format: "date-time", nullable: true },
          },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: { "cache-control": "public, max-age=300" },
  });
}
