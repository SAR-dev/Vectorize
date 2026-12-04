import { listProjects } from "@app/core";
import { NextResponse } from "next/server";
import { getApiTokenUser } from "@/server/api-auth";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getApiTokenUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const projects = await listProjects(getDb(), {
    userId: user.id,
    isInstanceAdmin: user.isAdmin,
    includeStats: false,
  });

  return NextResponse.json({
    projects: projects.map((project) => ({
      id: project.id,
      key: project.key,
      name: project.name,
      description: project.description,
      role: project.membershipRole,
      defaultRole: project.defaultRole,
    })),
  });
}
