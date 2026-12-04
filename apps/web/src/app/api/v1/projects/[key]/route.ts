import {
  assertCan,
  getProjectByKey,
  listProjectFields,
  listProjectIssueTypes,
  listProjectLabels,
  listProjectMembers,
  listProjectStatuses,
  listSecurityLevels,
  resolveProjectContext,
} from "@app/core";
import { authenticateApi } from "@/server/api-auth";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request);
  if ("response" in auth) {
    return auth.response;
  }

  const { key } = await context.params;
  try {
    const db = getDb();
    const project = await getProjectByKey(db, key);
    if (!project) {
      return apiError("NOT_FOUND", "Project not found", 404, {
        headers: auth.headers,
      });
    }

    const projectContext = await resolveProjectContext(db, {
      projectId: project.id,
      userId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    if (!projectContext) {
      return apiError("NOT_FOUND", "Project not found", 404, {
        headers: auth.headers,
      });
    }
    assertCan(projectContext.access, "view");

    const [statuses, issueTypes, labels, members, fields, securityLevels] = await Promise.all([
      listProjectStatuses(db, project.id),
      listProjectIssueTypes(db, project.id, { includeArchived: true }),
      listProjectLabels(db, project.id),
      listProjectMembers(db, project.id),
      listProjectFields(db, project.id),
      listSecurityLevels(db, {
        projectId: project.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
      }),
    ]);

    return apiJson(
      {
        project: {
          id: project.id,
          key: project.key,
          name: project.name,
          description: project.description,
          defaultRole: project.defaultRole,
          archivedAt: project.archivedAt?.toISOString() ?? null,
          url: `${new URL(request.url).origin}/p/${project.key}`,
        },
        statuses: statuses.map((status) => ({
          id: status.id,
          name: status.name,
          category: status.category,
          isInitial: status.isInitial,
          position: status.position,
        })),
        issueTypes: issueTypes.map((type) => ({
          id: type.id,
          key: type.key,
          name: type.name,
          baseType: type.baseType,
          isDefault: type.isDefault,
          archivedAt: type.archivedAt?.toISOString() ?? null,
        })),
        labels: labels.map((label) => ({
          id: label.id,
          name: label.name,
          color: label.color,
        })),
        members: members.map((member) => ({
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
        })),
        fields: fields.map((field) => ({
          id: field.id,
          key: field.key,
          name: field.name,
          type: field.type,
          required: field.required,
          config: field.config,
        })),
        securityLevels: securityLevels.map((level) => ({
          id: level.id,
          name: level.name,
          description: level.description,
          members: level.members.map((member) => ({
            id: member.id,
            name: member.name,
          })),
        })),
      },
      { headers: auth.headers },
    );
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
