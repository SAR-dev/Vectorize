import {
  can,
  getProjectByKey,
  isOpenIssue,
  listIssues,
  listNotifications,
  listProjectMembers,
  listProjectSprints,
  listProjectStatuses,
  resolveProjectContext,
} from "@app/core";
import { Avatar, buttonVariants, EmptyState, PageHeader } from "@app/ui";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Clock3,
  ListChecks,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { SummaryCreate } from "./summary-create";
import "../../home.css";
import "./summary.css";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
};

type IssueItem = Awaited<ReturnType<typeof listIssues>>["items"][number];

const DAY = 86_400_000;

function relativeTime(iso: string, locale: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const absolute = Math.abs(seconds);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (absolute < 60) {
    return formatter.format(seconds, "second");
  }
  if (absolute < 3600) {
    return formatter.format(Math.round(seconds / 60), "minute");
  }
  if (absolute < DAY / 1000) {
    return formatter.format(Math.round(seconds / 3600), "hour");
  }
  if (absolute < (30 * DAY) / 1000) {
    return formatter.format(Math.round(seconds / (DAY / 1000)), "day");
  }
  return new Date(iso).toLocaleDateString(locale);
}

function countBy<T extends string>(items: IssueItem[], key: (item: IssueItem) => T) {
  return items.reduce<Record<string, number>>((accumulator, item) => {
    const value = key(item);
    accumulator[value] = (accumulator[value] ?? 0) + 1;
    return accumulator;
  }, {});
}

async function allIssues(
  db: ReturnType<typeof getDb>,
  projectId: string,
  actorId: string,
  instanceAdmin: boolean,
): Promise<IssueItem[]> {
  const rows: IssueItem[] = [];
  let cursor: Awaited<ReturnType<typeof listIssues>>["nextCursor"] = null;

  for (let pageIndex = 0; pageIndex < 5; pageIndex += 1) {
    const page = await listIssues(db, {
      projectId,
      actorId,
      instanceAdmin,
      limit: 100,
      order: "updated",
      cursor,
    });
    rows.push(...page.items);
    cursor = page.nextCursor;
    if (!cursor) {
      break;
    }
  }

  return rows;
}

export default async function ProjectSummaryPage({ params }: PageProps) {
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

  const [statuses, members, sprints, issues, notifications] = await Promise.all([
    listProjectStatuses(db, project.id),
    listProjectMembers(db, project.id),
    listProjectSprints(db, project.id),
    allIssues(db, project.id, auth.user.id, auth.user.isAdmin),
    listNotifications(db, { userId: auth.user.id, limit: 40 }),
  ]);

  const t = await getTranslations("issues");
  const home = await getTranslations("home");
  const locale = await getLocale();
  const now = Date.now();
  const activeSprint = sprints.find((sprint) => sprint.state === "active");
  const openIssues = issues.filter(isOpenIssue);
  const statusCounts = countBy(issues, (issue) => issue.status.category);
  const priorityCounts = countBy(openIssues, (issue) => issue.priority);
  const typeCounts = countBy(openIssues, (issue) => issue.type);
  const dueSoon = openIssues.filter((issue) => {
    if (!issue.dueDate) {
      return false;
    }
    const due = new Date(`${issue.dueDate}T23:59:59`).getTime();
    return due <= now + 7 * DAY;
  });
  const recentlyUpdated = issues.filter(
    (issue) => now - new Date(issue.updatedAt).getTime() <= 7 * DAY,
  );
  const unassigned = openIssues.filter((issue) => !issue.assignee);
  const workload = members
    .map((member) => ({
      member,
      count: openIssues.filter((issue) => issue.assignee?.id === member.id).length,
    }))
    .filter((row) => row.count > 0)
    .sort((left, right) => right.count - left.count);
  const sprintIssues = activeSprint
    ? issues.filter((issue) => issue.sprintId === activeSprint.id)
    : [];
  const sprintDone = sprintIssues.filter((issue) => issue.status.category === "done").length;
  const activity = notifications.filter((row) => row.projectKey === project.key).slice(0, 6);

  const stats = [
    { label: t("summaryOpen"), value: openIssues.length, icon: CircleDot },
    { label: t("summaryDueSoon"), value: dueSoon.length, icon: Clock3 },
    { label: t("summaryUpdated"), value: recentlyUpdated.length, icon: ListChecks },
    { label: t("unassigned"), value: unassigned.length, icon: AlertTriangle },
  ];

  const statusMax = Math.max(1, ...statuses.map((status) => statusCounts[status.category] ?? 0));
  const totalPriority = Math.max(1, openIssues.length);

  return (
    <>
      <PageHeader
        actions={
          can(context.access, "create_content") ? (
            <SummaryCreate members={members} projectId={project.id} statuses={statuses} />
          ) : undefined
        }
        description={project.description ?? t("summarySubtitle")}
        eyebrow={t("summary")}
        title={project.name}
      />

      <section aria-label={t("summary")} className="stat-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="stat-card" key={stat.label}>
              <span className="stat-card-icon">
                <Icon aria-hidden="true" className="size-4 shrink-0" />
              </span>
              <span className="stat-card-value">{stat.value}</span>
              <span className="stat-card-label">{stat.label}</span>
            </div>
          );
        })}
      </section>

      <div className="summary-grid">
        <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)] summary-card [&_[data-empty-state]]:mt-[var(--space-3)] [&_[data-empty-state]]:rounded-none [&_[data-empty-state]]:border-0 [&_[data-empty-state]]:bg-transparent [&_[data-empty-state]]:p-[var(--space-6)]">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon card-icon--neutral">
                <CircleDot aria-hidden="true" className="size-4 shrink-0" />
              </span>
              <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                {t("statusOverview")}
              </h2>
              <span className="text-fg-subtle">{t("allIssues")}</span>
            </div>
            <span className="count-pill">{issues.length}</span>
          </div>
          <div className="summary-bars">
            {statuses.map((status) => {
              const count = statusCounts[status.category] ?? 0;
              return (
                <div className="summary-bar-row" key={status.id}>
                  <span className={`status-dot status-dot--${status.category}`} />
                  <span className="summary-bar-label">{status.name}</span>
                  <span className="summary-bar-track">
                    <span
                      className={`summary-bar-fill summary-bar-fill--${status.category}`}
                      style={{ width: `${Math.round((count / statusMax) * 100)}%` }}
                    />
                  </span>
                  <span className="summary-bar-value">{count}</span>
                </div>
              );
            })}
          </div>
          {activeSprint ? (
            <div className="summary-sprint">
              <div>
                <strong>{activeSprint.name}</strong>
                <span className="text-fg-subtle">
                  {" "}
                  · {sprintDone}/{sprintIssues.length} {t("done")}
                </span>
              </div>
              <span className="summary-bar-track">
                <span
                  className="summary-bar-fill summary-bar-fill--done"
                  style={{
                    width: `${sprintIssues.length === 0 ? 0 : Math.round((sprintDone / sprintIssues.length) * 100)}%`,
                  }}
                />
              </span>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)] summary-card [&_[data-empty-state]]:mt-[var(--space-3)] [&_[data-empty-state]]:rounded-none [&_[data-empty-state]]:border-0 [&_[data-empty-state]]:bg-transparent [&_[data-empty-state]]:p-[var(--space-6)]">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon card-icon--neutral">
                <ListChecks aria-hidden="true" className="size-4 shrink-0" />
              </span>
              <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                {t("priorityBreakdown")}
              </h2>
              <span className="text-fg-subtle">{t("summaryOpen")}</span>
            </div>
          </div>
          <div className="summary-bars">
            {(["highest", "high", "medium", "low", "lowest"] as const).map((priority) => {
              const count = priorityCounts[priority] ?? 0;
              return (
                <div className="summary-bar-row" key={priority}>
                  <span className={`priority-mark priority-mark--${priority}`} />
                  <span className="summary-bar-label">
                    {t(`priority${priority.charAt(0).toUpperCase()}${priority.slice(1)}`)}
                  </span>
                  <span className="summary-bar-track">
                    <span
                      className="summary-bar-fill summary-bar-fill--accent"
                      style={{ width: `${Math.round((count / totalPriority) * 100)}%` }}
                    />
                  </span>
                  <span className="summary-bar-value">{count}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)] summary-card [&_[data-empty-state]]:mt-[var(--space-3)] [&_[data-empty-state]]:rounded-none [&_[data-empty-state]]:border-0 [&_[data-empty-state]]:bg-transparent [&_[data-empty-state]]:p-[var(--space-6)]">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon card-icon--neutral">
                <ListChecks aria-hidden="true" className="size-4 shrink-0" />
              </span>
              <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                {t("typesOfWork")}
              </h2>
              <span className="text-fg-subtle">{t("summaryOpen")}</span>
            </div>
          </div>
          <div className="summary-bars">
            {(["story", "task", "bug", "epic", "subtask"] as const).map((type) => {
              const count = typeCounts[type] ?? 0;
              return (
                <div className="summary-bar-row" key={type}>
                  <span className="summary-bar-label">
                    {t(`type${type.charAt(0).toUpperCase()}${type.slice(1)}`)}
                  </span>
                  <span className="summary-bar-track">
                    <span
                      className="summary-bar-fill summary-bar-fill--neutral"
                      style={{
                        width: `${Math.round((count / Math.max(1, openIssues.length)) * 100)}%`,
                      }}
                    />
                  </span>
                  <span className="summary-bar-value">{count}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-line-subtle bg-surface p-[var(--space-6)] summary-card [&_[data-empty-state]]:mt-[var(--space-3)] [&_[data-empty-state]]:rounded-none [&_[data-empty-state]]:border-0 [&_[data-empty-state]]:bg-transparent [&_[data-empty-state]]:p-[var(--space-6)]">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon card-icon--neutral">
                <Users aria-hidden="true" className="size-4 shrink-0" />
              </span>
              <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                {t("teamWorkload")}
              </h2>
              <span className="text-fg-subtle">{t("summaryOpen")}</span>
            </div>
          </div>
          <div className="summary-people">
            {workload.slice(0, 6).map((row) => (
              <div className="summary-person" key={row.member.id}>
                <Avatar name={row.member.name} size="sm" userId={row.member.id} />
                <span className="summary-person-name">{row.member.name}</span>
                <span className="summary-bar-track">
                  <span
                    className="summary-bar-fill summary-bar-fill--accent"
                    style={{
                      width: `${Math.round((row.count / Math.max(1, openIssues.length)) * 100)}%`,
                    }}
                  />
                </span>
                <span className="summary-bar-value">{row.count}</span>
              </div>
            ))}
            {workload.length === 0 ? (
              <p className="text-fg-subtle">{t("summaryNoWorkload")}</p>
            ) : null}
          </div>
        </section>

        <section className="col-span-full rounded-xl border border-line-subtle bg-surface p-[var(--space-6)] summary-card [&_[data-empty-state]]:mt-[var(--space-3)] [&_[data-empty-state]]:rounded-none [&_[data-empty-state]]:border-0 [&_[data-empty-state]]:bg-transparent [&_[data-empty-state]]:p-[var(--space-6)]">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon card-icon--neutral">
                <Clock3 aria-hidden="true" className="size-4 shrink-0" />
              </span>
              <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                {home("recentNotifications")}
              </h2>
            </div>
            <Link
              className={buttonVariants({ variant: "ghost", size: "sm" })}
              href={`/p/${project.key}/list`}
            >
              {home("viewAll")}
              <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </div>
          <div className="home-list">
            {activity.map((row) => (
              <div className="home-item" key={row.id}>
                {row.actorId ? (
                  <Avatar name={row.actorName ?? ""} size="sm" userId={row.actorId} />
                ) : null}
                <span className="home-actor">{row.actorName ?? "system"}</span>
                <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {row.type.replaceAll("_", " ")}
                </span>
                <span className="home-target">
                  {row.issueNumber ? `${row.projectKey}-${row.issueNumber}` : (row.pageTitle ?? "")}
                </span>
                <span className="home-when">
                  {relativeTime(row.createdAt.toISOString(), locale)}
                </span>
              </div>
            ))}
            {activity.length === 0 ? (
              <EmptyState
                description={home("noNotificationsCopy")}
                icon={<CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />}
                title={home("noNotifications")}
              />
            ) : null}
          </div>
        </section>
      </div>
    </>
  );
}
