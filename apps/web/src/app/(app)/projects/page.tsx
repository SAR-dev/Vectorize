import { listProjects, resolveSession, SESSION_COOKIE_NAME } from "@app/core";
import { FolderKanban } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getAuthSettings, getEnv } from "@/server/env";
import { NewProjectDialog } from "./new-project-dialog";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const t = await getTranslations("projects");
  const authT = await getTranslations("auth");
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const auth = token ? await resolveSession(getDb(), token, getAuthSettings(getEnv())) : null;

  const rows = auth
    ? await listProjects(getDb(), {
        userId: auth.user.id,
        isInstanceAdmin: auth.user.isAdmin,
      })
    : [];

  function roleLabel(project: (typeof rows)[number]): string {
    if (project.defaultRole === "viewer") {
      return t("roleView");
    }

    if (project.defaultRole === "editor") {
      return t("roleEdit");
    }

    return t("rolePrivate");
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("subtitle")}</p>
        </div>
        {auth ? <NewProjectDialog /> : null}
      </div>

      {rows.length > 0 ? (
        <div className="list">
          {rows.map((project) => (
            <Link className="list-row" href={`/p/${project.key}/list`} key={project.id}>
              <div className="row">
                <span className="badge badge--accent mono">{project.key}</span>
                <div>
                  <strong>{project.name}</strong>
                  <div className="subtle">{roleLabel(project)}</div>
                </div>
              </div>
              <span className="subtle">{project.description ?? ""}</span>
            </Link>
          ))}
        </div>
      ) : null}

      {!auth ? (
        <div className="empty">
          <div className="empty-mark">
            <FolderKanban className="nav-icon" aria-hidden="true" />
          </div>
          <strong>{t("signInToCreate")}</strong>
          <p className="card-copy" style={{ marginTop: "var(--space-5)" }}>
            <Link className="btn btn--primary" href="/login">
              {authT("signIn")}
            </Link>
          </p>
        </div>
      ) : null}

      {auth && rows.length === 0 ? (
        <div className="empty">
          <div className="empty-mark">
            <FolderKanban className="nav-icon" aria-hidden="true" />
          </div>
          <strong>{t("emptyTitle")}</strong>
          <p className="card-copy" style={{ maxWidth: 480, marginInline: "auto" }}>
            {t("emptyCopy")}
          </p>
        </div>
      ) : null}
    </>
  );
}
