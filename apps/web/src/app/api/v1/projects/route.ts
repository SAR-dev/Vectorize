import { listProjects } from "@app/core";
import { authenticateApi } from "@/server/api-auth";
import { apiException, apiJson } from "@/server/api-response";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await authenticateApi(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const origin = new URL(request.url).origin;
    const projects = await listProjects(getDb(), {
      userId: auth.user.id,
      isInstanceAdmin: auth.user.isAdmin,
      includeStats: false,
    });

    return apiJson(
      {
        projects: projects.map((project) => ({
          id: project.id,
          key: project.key,
          name: project.name,
          description: project.description,
          role: project.membershipRole,
          defaultRole: project.defaultRole,
          url: `${origin}/p/${project.key}`,
        })),
      },
      { headers: auth.headers },
    );
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
