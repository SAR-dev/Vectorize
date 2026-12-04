import { listProjects } from "@app/core";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader } from "@app/ui";
import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function DashboardsPage() {
  const auth = await getSessionAuth();
  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();
  const [projects, t, locale] = await Promise.all([
    listProjects(db, { userId: auth.user.id, isInstanceAdmin: auth.user.isAdmin }),
    getTranslations("dashboard"),
    getLocale(),
  ]);

  const totalOpen = projects.reduce((total, project) => total + project.openIssueCount, 0);
  const formatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <>
      <PageHeader description={t("subtitle")} title={t("title")} />
      <div className="mb-[var(--space-5)] grid grid-cols-2 gap-[var(--space-4)] md:grid-cols-4">
        <Card>
          <CardContent>
            <div className="text-[length:var(--text-2xl)] font-[number:var(--weight-semibold)]">
              {projects.length}
            </div>
            <div className="text-[length:var(--text-sm)] text-fg-muted">{t("projects")}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <div className="text-[length:var(--text-2xl)] font-[number:var(--weight-semibold)]">
              {totalOpen}
            </div>
            <div className="text-[length:var(--text-sm)] text-fg-muted">{t("openIssues")}</div>
          </CardContent>
        </Card>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={<LayoutDashboard aria-hidden="true" className="nav-icon" />}
          title={t("noProjects")}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t("projects")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[length:var(--text-sm)]">
                <thead className="text-[length:var(--text-xs)] uppercase tracking-[0.04em] text-fg-subtle">
                  <tr>
                    <th className="pb-[var(--space-2)]">{t("projects")}</th>
                    <th className="pb-[var(--space-2)]">{t("openIssues")}</th>
                    <th className="pb-[var(--space-2)]">{t("lastActivity")}</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr className="border-t border-line-subtle" key={project.id}>
                      <td className="py-[var(--space-2)]">
                        <Link
                          className="font-[number:var(--weight-medium)] hover:text-accent"
                          href={`/p/${project.key}`}
                        >
                          <span className="mono text-[length:var(--text-xs)] text-fg-subtle">
                            {project.key}
                          </span>{" "}
                          {project.name}
                        </Link>
                      </td>
                      <td className="py-[var(--space-2)] tabular-nums">{project.openIssueCount}</td>
                      <td className="py-[var(--space-2)] text-fg-muted">
                        {formatter.format(project.lastActivityAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
