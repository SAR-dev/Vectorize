import { can, getProjectByKey, getProjectReports, resolveProjectContext } from "@app/core";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader } from "@app/ui";
import { BarChart3 } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function ProjectReportsPage({ params }: PageProps) {
  const { key } = await params;
  const auth = await getSessionAuth();
  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();
  const project = await getProjectByKey(db, key);
  if (!project) {
    notFound();
  }

  const context = await resolveProjectContext(db, {
    projectId: project.id,
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  if (!context || !can(context.access, "view")) {
    notFound();
  }

  const [reports, t] = await Promise.all([
    getProjectReports(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    }),
    getTranslations("reports"),
  ]);

  const maxBurndown = Math.max(1, ...reports.burndown.map((point) => point.scope));
  const recentCreatedResolved = reports.createdResolved.slice(-14);
  const maxFlow = Math.max(
    1,
    ...recentCreatedResolved.map((point) => Math.max(point.created, point.resolved)),
  );

  return (
    <>
      <PageHeader
        actions={
          <Link className="btn btn--secondary" href={`/p/${project.key}/reports/time`}>
            {t("timeReport")}
          </Link>
        }
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <Card>
        <CardHeader>
          <CardTitle>{t("createdResolved")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-2)]">
          <div className="flex items-center gap-[var(--space-3)] text-[length:var(--text-xs)] text-fg-subtle">
            <span className="w-[7rem] shrink-0" />
            <span className="flex-1">{t("created")}</span>
            <span className="flex-1">{t("resolved")}</span>
          </div>
          {recentCreatedResolved.map((point) => (
            <div className="flex items-center gap-[var(--space-3)]" key={point.day}>
              <span className="mono w-[7rem] shrink-0 text-[length:var(--text-xs)] text-fg-subtle">
                {point.day}
              </span>
              <span className="flex flex-1 items-center gap-[var(--space-2)]">
                <span className="h-[var(--space-3)] flex-1 overflow-hidden rounded-full bg-subtle">
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${Math.round((point.created / maxFlow) * 100)}%` }}
                  />
                </span>
                <span className="w-[2rem] text-right text-[length:var(--text-xs)] tabular-nums text-fg-muted">
                  {point.created}
                </span>
              </span>
              <span className="flex flex-1 items-center gap-[var(--space-2)]">
                <span className="h-[var(--space-3)] flex-1 overflow-hidden rounded-full bg-subtle">
                  <span
                    className="block h-full rounded-full bg-success"
                    style={{ width: `${Math.round((point.resolved / maxFlow) * 100)}%` }}
                  />
                </span>
                <span className="w-[2rem] text-right text-[length:var(--text-xs)] tabular-nums text-fg-muted">
                  {point.resolved}
                </span>
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {reports.summaries.length === 0 ? (
        <EmptyState
          icon={<BarChart3 aria-hidden="true" className="nav-icon" />}
          title={t("noSprints")}
        />
      ) : (
        <div className="flex flex-col gap-[var(--space-5)]">
          <Card>
            <CardHeader>
              <CardTitle>{t("velocity")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[length:var(--text-sm)]">
                  <thead className="text-[length:var(--text-xs)] uppercase tracking-[0.04em] text-fg-subtle">
                    <tr>
                      <th className="pb-[var(--space-2)]">{t("sprint")}</th>
                      <th className="pb-[var(--space-2)]">{t("state")}</th>
                      <th className="pb-[var(--space-2)]">{t("scope")}</th>
                      <th className="pb-[var(--space-2)]">{t("completed")}</th>
                      <th className="pb-[var(--space-2)]">{t("remaining")}</th>
                      <th className="pb-[var(--space-2)]">{t("issues")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.summaries.map((sprint) => (
                      <tr className="border-t border-line-subtle" key={sprint.id}>
                        <td className="py-[var(--space-2)]">{sprint.name}</td>
                        <td className="py-[var(--space-2)] text-fg-muted">{sprint.state}</td>
                        <td className="py-[var(--space-2)] tabular-nums">{sprint.scope}</td>
                        <td className="py-[var(--space-2)] tabular-nums">{sprint.completed}</td>
                        <td className="py-[var(--space-2)] tabular-nums">{sprint.remaining}</td>
                        <td className="py-[var(--space-2)] tabular-nums">
                          {sprint.completedCount}/{sprint.issueCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("burndown")}</CardTitle>
            </CardHeader>
            <CardContent>
              {reports.burndown.length === 0 ? (
                <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noData")}</p>
              ) : (
                <div className="flex flex-col gap-[var(--space-2)]">
                  {reports.burndown.map((point) => (
                    <div className="flex items-center gap-[var(--space-3)]" key={point.day}>
                      <span className="mono w-[7rem] shrink-0 text-[length:var(--text-xs)] text-fg-subtle">
                        {point.day}
                      </span>
                      <span className="h-[var(--space-3)] flex-1 overflow-hidden rounded-full bg-subtle">
                        <span
                          className="block h-full rounded-full bg-accent"
                          style={{ width: `${Math.round((point.remaining / maxBurndown) * 100)}%` }}
                        />
                      </span>
                      <span className="w-[4rem] text-right text-[length:var(--text-xs)] tabular-nums text-fg-muted">
                        {point.remaining}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
