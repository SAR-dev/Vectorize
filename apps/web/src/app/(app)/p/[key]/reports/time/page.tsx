import { can, getProjectByKey, getTimeReport, resolveProjectContext } from "@app/core";
import { Card, CardContent, CardHeader, CardTitle, PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ key: string }> };

function hours(seconds: number) {
  return (seconds / 3600).toFixed(1);
}

export default async function TimeReportPage({ params }: PageProps) {
  const { key } = await params;
  const auth = await getSessionAuth();
  if (!auth) redirect("/landing");
  const db = getDb();
  const project = await getProjectByKey(db, key);
  if (!project) notFound();
  const context = await resolveProjectContext(db, {
    projectId: project.id,
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  if (!context || !can(context.access, "view")) notFound();
  const [report, t] = await Promise.all([
    getTimeReport(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    }),
    getTranslations("timeReport"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <div className="flex flex-col gap-[var(--space-5)]">
        <Card>
          <CardHeader>
            <CardTitle>{t("total", { hours: hours(report.totalSeconds) })}</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-left text-[length:var(--text-sm)]">
              <thead className="text-[length:var(--text-xs)] uppercase tracking-[0.04em] text-fg-subtle">
                <tr>
                  <th className="pb-[var(--space-2)]">{t("person")}</th>
                  <th className="pb-[var(--space-2)]">{t("hours")}</th>
                  <th className="pb-[var(--space-2)]">{t("entries")}</th>
                </tr>
              </thead>
              <tbody>
                {report.users.map((row) => (
                  <tr className="border-t border-line-subtle" key={row.userId}>
                    <td className="py-[var(--space-2)]">{row.name}</td>
                    <td className="py-[var(--space-2)] tabular-nums">{hours(row.seconds)}</td>
                    <td className="py-[var(--space-2)] tabular-nums">{row.entries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("byIssue")}</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-left text-[length:var(--text-sm)]">
              <thead className="text-[length:var(--text-xs)] uppercase tracking-[0.04em] text-fg-subtle">
                <tr>
                  <th className="pb-[var(--space-2)]">{t("issue")}</th>
                  <th className="pb-[var(--space-2)]">{t("hours")}</th>
                  <th className="pb-[var(--space-2)]">{t("entries")}</th>
                </tr>
              </thead>
              <tbody>
                {report.issues.map((row) => (
                  <tr className="border-t border-line-subtle" key={row.issueId}>
                    <td className="py-[var(--space-2)]">
                      <span className="mono text-[length:var(--text-xs)] text-fg-subtle">
                        {row.key}
                      </span>{" "}
                      {row.title}
                    </td>
                    <td className="py-[var(--space-2)] tabular-nums">{hours(row.seconds)}</td>
                    <td className="py-[var(--space-2)] tabular-nums">{row.entries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
