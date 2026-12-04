import { listIssues, listNotifications, listPages, listProjects, listSpaces } from "@app/core";
import { Avatar } from "@app/ui";
import {
  ArrowRight,
  Bug,
  CheckSquare,
  FileText,
  Inbox,
  Layers,
  ListTree,
  Search,
} from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

type ResolvedSession = NonNullable<Awaited<ReturnType<typeof getSessionAuth>>>;

type AssignedIssue = {
  id: string;
  key: string;
  title: string;
  projectKey: string;
  status: string;
  statusCategory: "todo" | "in_progress" | "done";
  priority: string;
  type: string;
  updatedAt: string;
};

type RecentPage = {
  id: string;
  spaceKey: string;
  title: string;
  updatedAt: string;
};

type ActivityItem = {
  id: string;
  actorName: string;
  actorId: string;
  type: string;
  projectKey: string | null;
  issueNumber: number | null;
  spaceKey: string | null;
  pageTitle: string | null;
  createdAt: string;
};

function cap(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function relativeTime(iso: string, locale: string): string {
  const then = new Date(iso).getTime();
  const seconds = Math.round((then - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (abs < 60) {
    return rtf.format(seconds, "second");
  }
  if (abs < 3600) {
    return rtf.format(Math.round(seconds / 60), "minute");
  }
  if (abs < 86400) {
    return rtf.format(Math.round(seconds / 3600), "hour");
  }
  if (abs < 30 * 86400) {
    return rtf.format(Math.round(seconds / 86400), "day");
  }
  return new Date(iso).toLocaleDateString(locale);
}

function greetingKey(hour: number): "Morning" | "Afternoon" | "Evening" {
  if (hour >= 5 && hour < 12) {
    return "Morning";
  }
  if (hour >= 12 && hour < 18) {
    return "Afternoon";
  }
  return "Evening";
}

function userHour(timeZone: string | null): number {
  if (timeZone) {
    try {
      const hour = Number(
        new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone }),
      );
      if (Number.isFinite(hour)) {
        return hour % 24;
      }
    } catch {
      // invalid IANA zone — fall back to server time
    }
  }
  return new Date().getHours();
}

function TypeIcon({ type }: { type: string }) {
  if (type === "bug") {
    return <Bug className="nav-icon issue-type issue-type--bug" aria-hidden="true" />;
  }
  if (type === "epic") {
    return <Layers className="nav-icon issue-type issue-type--epic" aria-hidden="true" />;
  }
  if (type === "subtask") {
    return <ListTree className="nav-icon issue-type" aria-hidden="true" />;
  }
  return <CheckSquare className="nav-icon issue-type" aria-hidden="true" />;
}

async function assignedIssues(
  db: ReturnType<typeof getDb>,
  auth: ResolvedSession,
): Promise<AssignedIssue[]> {
  const projects = await listProjects(db, {
    userId: auth.user.id,
    isInstanceAdmin: auth.user.isAdmin,
  });
  const rows: AssignedIssue[] = [];

  for (const project of projects.slice(0, 12)) {
    const page = await listIssues(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
      limit: 20,
      sort: "updated",
      direction: "desc",
    });

    for (const issue of page.items) {
      if (issue.assignee?.id === auth.user.id && issue.status.category !== "done") {
        rows.push({
          id: issue.id,
          key: issue.key,
          title: issue.title,
          projectKey: project.key,
          status: issue.status.name,
          statusCategory: issue.status.category,
          priority: issue.priority,
          type: issue.type,
          updatedAt: issue.updatedAt.toISOString(),
        });
      }
    }
  }

  return rows.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, 5);
}

async function recentPages(
  db: ReturnType<typeof getDb>,
  auth: ResolvedSession,
): Promise<RecentPage[]> {
  const spaces = await listSpaces(db, {
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  const rows: RecentPage[] = [];

  for (const space of spaces.slice(0, 8)) {
    const pages = await listPages(db, {
      spaceId: space.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });

    for (const page of pages) {
      rows.push({
        id: page.id,
        spaceKey: space.key,
        title: page.title,
        updatedAt: page.updatedAt.toISOString(),
      });
    }
  }

  return rows.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, 5);
}

async function recentActivity(
  db: ReturnType<typeof getDb>,
  auth: ResolvedSession,
): Promise<ActivityItem[]> {
  const rows = await listNotifications(db, { userId: auth.user.id, limit: 5 });

  return rows.map((row) => ({
    id: row.id,
    actorName: row.actorName ?? "",
    actorId: row.actorId ?? row.id,
    type: row.type,
    projectKey: row.projectKey,
    issueNumber: row.issueNumber,
    spaceKey: row.spaceKey,
    pageTitle: row.pageTitle,
    createdAt: row.createdAt.toISOString(),
  }));
}

export default async function HomePage() {
  const t = await getTranslations("home");
  const tIssues = await getTranslations("issues");
  const auth = await getSessionAuth();
  const db = getDb();

  const [issues, pages, activity] = auth
    ? await Promise.all([assignedIssues(db, auth), recentPages(db, auth), recentActivity(db, auth)])
    : ([[], [], []] as [AssignedIssue[], RecentPage[], ActivityItem[]]);

  const locale = auth?.user.locale ?? "en";
  const name = auth ? (auth.user.name.split(/\s+/)[0] ?? auth.user.name) : "";
  const greeting = t(`greeting${greetingKey(userHour(auth?.user.timezone ?? null))}`, { name });

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">{greeting}</h1>
          <p className="sub">{t("subtitle")}</p>
        </div>
        <Link className="btn btn--primary" href="/search">
          <Search className="nav-icon" aria-hidden="true" />
          {t("openSearch")}
        </Link>
      </div>

      <div className="grid">
        <section className="card card--primary">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon">
                <CheckSquare className="nav-icon" aria-hidden="true" />
              </span>
              <h2 className="h2">{t("myOpenIssues")}</h2>
              <span className="count-pill">{issues.length}</span>
            </div>
            <span className="subtle" style={{ fontSize: "var(--text-xs)" }}>
              {t("assigned", { count: issues.length })}
            </span>
          </div>

          {issues.length === 0 ? (
            <div className="empty">
              <div className="empty-mark">
                <Inbox className="nav-icon" aria-hidden="true" />
              </div>
              <strong>{t("noIssuesTitle")}</strong>
              <p className="card-copy">{t("noIssuesCopy")}</p>
            </div>
          ) : (
            <div className="home-list">
              {issues.map((issue) => (
                <Link
                  className="home-item home-item--issue"
                  href={`/p/${issue.projectKey}/list?issue=${issue.id}`}
                  key={issue.id}
                >
                  <TypeIcon type={issue.type} />
                  <span className="home-issue-key mono">{issue.key}</span>
                  <span className="home-title">{issue.title}</span>
                  <span className="home-meta">
                    <span className="badge">{tIssues(`priority${cap(issue.priority)}`)}</span>
                    <span className={`badge badge--${issue.statusCategory} home-issue-status`}>
                      <span className="dot" aria-hidden="true" />
                      {issue.status}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="card card--secondary">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon card-icon--neutral">
                <FileText className="nav-icon" aria-hidden="true" />
              </span>
              <h2 className="h2">{t("recentPages")}</h2>
              <span className="count-pill">{pages.length}</span>
            </div>
            <Link className="btn btn--ghost btn--sm" href="/spaces">
              {t("viewAll")}
              <ArrowRight className="nav-icon" aria-hidden="true" />
            </Link>
          </div>

          {pages.length === 0 ? (
            <div className="empty">
              <div className="empty-mark">
                <FileText className="nav-icon" aria-hidden="true" />
              </div>
              <strong>{t("noPages")}</strong>
              <p className="card-copy">{t("noPagesCopy")}</p>
            </div>
          ) : (
            <div className="home-list">
              {pages.map((page) => (
                <Link
                  className="home-item home-item--page"
                  href={`/s/${page.spaceKey}/${page.id}`}
                  key={page.id}
                >
                  <FileText className="nav-icon" aria-hidden="true" />
                  <span className="home-title">{page.title}</span>
                  <span className="home-when">{relativeTime(page.updatedAt, locale)}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="card card--wide">
          <div className="card-head">
            <div className="card-heading">
              <span className="card-icon card-icon--neutral">
                <Inbox className="nav-icon" aria-hidden="true" />
              </span>
              <h2 className="h2">{t("recentActivity")}</h2>
              <span className="count-pill">{activity.length}</span>
            </div>
            <Link className="btn btn--ghost btn--sm" href="/notifications">
              {t("viewAll")}
              <ArrowRight className="nav-icon" aria-hidden="true" />
            </Link>
          </div>

          {activity.length === 0 ? (
            <div className="empty">
              <div className="empty-mark">
                <Inbox className="nav-icon" aria-hidden="true" />
              </div>
              <strong>{t("noActivity")}</strong>
              <p className="card-copy">{t("noActivityCopy")}</p>
            </div>
          ) : (
            <div className="home-list">
              {activity.map((item) => (
                <div className="home-item" key={item.id}>
                  <Avatar name={item.actorName} size="sm" userId={item.actorId} />
                  <span className="home-actor">{item.actorName}</span>
                  <span className="badge">{item.type.replaceAll("_", " ")}</span>
                  <span className="home-target">
                    {item.projectKey && item.issueNumber ? (
                      <span className="mono">
                        {item.projectKey}-{item.issueNumber}
                      </span>
                    ) : (
                      (item.pageTitle ?? "")
                    )}
                  </span>
                  <span className="home-when">{relativeTime(item.createdAt, locale)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
