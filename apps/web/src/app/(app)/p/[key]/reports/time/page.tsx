import { can, getProjectByKey, getTimeReport, resolveProjectContext } from "@app/core";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@app/ui";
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("person")}</TableHead>
                  <TableHead>{t("hours")}</TableHead>
                  <TableHead>{t("entries")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.users.map((row) => (
                  <TableRow key={row.userId}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell className="tabular-nums">{hours(row.seconds)}</TableCell>
                    <TableCell className="tabular-nums">{row.entries}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("byIssue")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("issue")}</TableHead>
                  <TableHead>{t("hours")}</TableHead>
                  <TableHead>{t("entries")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.issues.map((row) => (
                  <TableRow key={row.issueId}>
                    <TableCell>
                      <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                        {row.key}
                      </span>{" "}
                      {row.title}
                    </TableCell>
                    <TableCell className="tabular-nums">{hours(row.seconds)}</TableCell>
                    <TableCell className="tabular-nums">{row.entries}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
