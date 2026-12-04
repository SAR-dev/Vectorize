"use client";

import { Avatar } from "@app/ui";
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckSquare,
  Clock3,
  FileText,
  Inbox,
  Layers,
  ListChecks,
  Star,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useStarredProjects } from "@/lib/use-starred";

export type HomeIssue = {
  id: string;
  key: string;
  title: string;
  projectKey: string;
  status: string;
  statusCategory: "todo" | "in_progress" | "done";
  priority: string;
  type: string;
  assigneeId: string | null;
  dueDate: string | null;
  updatedAt: string;
};

export type HomePageItem = {
  id: string;
  spaceKey: string;
  title: string;
  updatedAt: string;
};

export type HomeNotification = {
  id: string;
  actorName: string;
  actorId: string;
  type: string;
  projectKey: string | null;
  issueNumber: number | null;
  issueId: string | null;
  spaceKey: string | null;
  pageId: string | null;
  pageTitle: string | null;
  createdAt: string;
};

export type HomeProject = {
  id: string;
  key: string;
  name: string;
  description: string | null;
};

type Tab = "forYou" | "assigned" | "due" | "mentions" | "starred" | "recent";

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
  if (absolute < 86_400) {
    return formatter.format(Math.round(seconds / 3600), "hour");
  }
  if (absolute < 30 * 86_400) {
    return formatter.format(Math.round(seconds / 86_400), "day");
  }
  return new Date(iso).toLocaleDateString(locale);
}

function TypeIcon({ type }: { type: string }) {
  if (type === "bug") {
    return <span className="issue-type issue-type--bug">●</span>;
  }
  if (type === "epic") {
    return <Layers aria-hidden="true" className="nav-icon issue-type issue-type--epic" />;
  }
  return <CheckSquare aria-hidden="true" className="nav-icon issue-type" />;
}

function IssueList({
  issues,
  empty,
  emptyCopy,
}: {
  issues: HomeIssue[];
  empty: string;
  emptyCopy: string;
}) {
  const locale = useLocale();
  const t = useTranslations("issues");

  if (issues.length === 0) {
    return (
      <div className="empty">
        <div className="empty-mark">
          <Inbox aria-hidden="true" className="nav-icon" />
        </div>
        <strong>{empty}</strong>
        <p className="card-copy">{emptyCopy}</p>
      </div>
    );
  }

  return (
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
            <span className={`badge badge--${issue.statusCategory}`}>
              <span className="dot" aria-hidden="true" />
              {issue.status}
            </span>
            {issue.dueDate ? (
              <span className="badge badge--warning" title={t("dueSoon")}>
                <CalendarClock aria-hidden="true" className="nav-icon" />
                {new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(
                  new Date(`${issue.dueDate}T00:00:00`),
                )}
              </span>
            ) : null}
          </span>
        </Link>
      ))}
    </div>
  );
}

export function HomeDashboard({
  assigned,
  dueSoon,
  recent,
  mentions,
  pages,
  projects,
  activity,
}: {
  assigned: HomeIssue[];
  dueSoon: HomeIssue[];
  recent: HomeIssue[];
  mentions: HomeNotification[];
  pages: HomePageItem[];
  projects: HomeProject[];
  activity: HomeNotification[];
}) {
  const t = useTranslations("issues");
  const home = useTranslations("home");
  const locale = useLocale();
  const { starred } = useStarredProjects();
  const [tab, setTab] = useState<Tab>("forYou");

  const starredProjects = useMemo(
    () => projects.filter((project) => starred.includes(project.key)),
    [projects, starred],
  );

  const tabs: Array<{ id: Tab; label: string; count?: number }> = [
    { id: "forYou", label: t("forYou") },
    { id: "assigned", label: t("assignedToMe"), count: assigned.length },
    { id: "due", label: t("dueSoon"), count: dueSoon.length },
    { id: "mentions", label: t("mentions"), count: mentions.length },
    { id: "starred", label: t("starred"), count: starredProjects.length },
    { id: "recent", label: t("recentlyUpdated"), count: recent.length },
  ];

  return (
    <>
      <div className="home-tabs" role="tablist" aria-label={t("forYou")}>
        {tabs.map((item) => (
          <button
            aria-selected={tab === item.id}
            className="home-tab"
            key={item.id}
            onClick={() => setTab(item.id)}
            role="tab"
            type="button"
          >
            {item.label}
            {item.count ? <span className="count-pill">{item.count}</span> : null}
          </button>
        ))}
      </div>

      {tab === "forYou" ? (
        <div className="home-feed">
          <section className="card card--wide">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon">
                  <CalendarClock aria-hidden="true" className="nav-icon" />
                </span>
                <h2 className="h2">{t("dueSoon")}</h2>
                <span className="count-pill">{dueSoon.length}</span>
              </div>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => setTab("due")}
                type="button"
              >
                {home("viewAll")}
                <ArrowRight aria-hidden="true" className="nav-icon" />
              </button>
            </div>
            <IssueList
              empty={t("noDueSoon")}
              emptyCopy={t("noDueSoonCopy")}
              issues={dueSoon.slice(0, 4)}
            />
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <Bell aria-hidden="true" className="nav-icon" />
                </span>
                <h2 className="h2">{t("mentions")}</h2>
                <span className="count-pill">{mentions.length}</span>
              </div>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => setTab("mentions")}
                type="button"
              >
                {home("viewAll")}
                <ArrowRight aria-hidden="true" className="nav-icon" />
              </button>
            </div>
            <MentionsList mentions={mentions.slice(0, 3)} />
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <ListChecks aria-hidden="true" className="nav-icon" />
                </span>
                <h2 className="h2">{t("assignedToMe")}</h2>
                <span className="count-pill">{assigned.length}</span>
              </div>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => setTab("assigned")}
                type="button"
              >
                {home("viewAll")}
                <ArrowRight aria-hidden="true" className="nav-icon" />
              </button>
            </div>
            <IssueList
              empty={home("noIssuesTitle")}
              emptyCopy={home("noIssuesCopy")}
              issues={assigned.slice(0, 5)}
            />
          </section>

          <section className="card card--wide">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <Clock3 aria-hidden="true" className="nav-icon" />
                </span>
                <h2 className="h2">{home("recentActivity")}</h2>
              </div>
              <Link className="btn btn--ghost btn--sm" href="/notifications">
                {home("viewAll")}
                <ArrowRight aria-hidden="true" className="nav-icon" />
              </Link>
            </div>
            <ActivityList activity={activity.slice(0, 6)} locale={locale} />
          </section>
        </div>
      ) : null}

      {tab === "assigned" ? (
        <IssueList
          empty={home("noIssuesTitle")}
          emptyCopy={home("noIssuesCopy")}
          issues={assigned}
        />
      ) : null}

      {tab === "due" ? (
        <IssueList empty={t("noDueSoon")} emptyCopy={t("noDueSoonCopy")} issues={dueSoon} />
      ) : null}

      {tab === "mentions" ? <MentionsList mentions={mentions} /> : null}

      {tab === "starred" ? (
        starredProjects.length === 0 ? (
          <div className="empty">
            <div className="empty-mark">
              <Star aria-hidden="true" className="nav-icon" />
            </div>
            <strong>{t("noStarred")}</strong>
            <p className="card-copy">{t("noStarredCopy")}</p>
            <Link className="btn btn--primary btn--sm" href="/projects">
              {t("openProject")}
            </Link>
          </div>
        ) : (
          <div className="space-grid">
            {starredProjects.map((project) => (
              <Link className="space-card" href={`/p/${project.key}`} key={project.id}>
                <div className="space-card-head">
                  <span className="space-card-icon">
                    <Star aria-hidden="true" className="nav-icon" />
                  </span>
                </div>
                <div>
                  <h2 className="space-card-title">{project.name}</h2>
                  {project.description ? (
                    <p className="space-card-copy">{project.description}</p>
                  ) : null}
                </div>
                <div className="space-card-foot">
                  <span className="mono">{project.key}</span>
                  <ArrowRight aria-hidden="true" className="nav-icon" />
                </div>
              </Link>
            ))}
          </div>
        )
      ) : null}

      {tab === "recent" ? (
        <div className="home-feed home-feed--two">
          <section className="card">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <Clock3 aria-hidden="true" className="nav-icon" />
                </span>
                <h2 className="h2">{t("recentlyUpdated")}</h2>
              </div>
            </div>
            <IssueList empty={t("noRecent")} emptyCopy={t("noRecentCopy")} issues={recent} />
          </section>
          <section className="card">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <FileText aria-hidden="true" className="nav-icon" />
                </span>
                <h2 className="h2">{home("recentPages")}</h2>
              </div>
            </div>
            <PageList pages={pages} />
          </section>
        </div>
      ) : null}
    </>
  );
}

function MentionsList({ mentions }: { mentions: HomeNotification[] }) {
  const t = useTranslations("issues");
  const locale = useLocale();

  if (mentions.length === 0) {
    return (
      <div className="empty">
        <div className="empty-mark">
          <Bell aria-hidden="true" className="nav-icon" />
        </div>
        <strong>{t("noMentions")}</strong>
        <p className="card-copy">{t("noMentionsCopy")}</p>
      </div>
    );
  }

  return (
    <div className="home-list">
      {mentions.map((mention) => (
        <Link
          className="home-item"
          href={
            mention.projectKey && mention.issueId
              ? `/p/${mention.projectKey}/list?issue=${mention.issueId}`
              : mention.spaceKey && mention.pageId
                ? `/s/${mention.spaceKey}/${mention.pageId}`
                : "/notifications"
          }
          key={mention.id}
        >
          <Avatar name={mention.actorName} size="sm" userId={mention.actorId} />
          <span className="home-actor">{mention.actorName}</span>
          <span className="home-target">
            {mention.issueNumber
              ? `${mention.projectKey}-${mention.issueNumber}`
              : (mention.pageTitle ?? mention.type.replaceAll("_", " "))}
          </span>
          <span className="home-when">{relativeTime(mention.createdAt, locale)}</span>
        </Link>
      ))}
    </div>
  );
}

function ActivityList({ activity, locale }: { activity: HomeNotification[]; locale: string }) {
  const home = useTranslations("home");

  if (activity.length === 0) {
    return (
      <div className="empty">
        <div className="empty-mark">
          <Inbox aria-hidden="true" className="nav-icon" />
        </div>
        <strong>{home("noActivity")}</strong>
        <p className="card-copy">{home("noActivityCopy")}</p>
      </div>
    );
  }

  return (
    <div className="home-list">
      {activity.map((item) => (
        <div className="home-item" key={item.id}>
          <Avatar name={item.actorName} size="sm" userId={item.actorId} />
          <span className="home-actor">{item.actorName}</span>
          <span className="badge">{item.type.replaceAll("_", " ")}</span>
          <span className="home-target">
            {item.projectKey && item.issueNumber
              ? `${item.projectKey}-${item.issueNumber}`
              : (item.pageTitle ?? "")}
          </span>
          <span className="home-when">{relativeTime(item.createdAt, locale)}</span>
        </div>
      ))}
    </div>
  );
}

function PageList({ pages }: { pages: HomePageItem[] }) {
  const home = useTranslations("home");
  const locale = useLocale();

  if (pages.length === 0) {
    return (
      <div className="empty">
        <div className="empty-mark">
          <FileText aria-hidden="true" className="nav-icon" />
        </div>
        <strong>{home("noPages")}</strong>
        <p className="card-copy">{home("noPagesCopy")}</p>
      </div>
    );
  }

  return (
    <div className="home-list">
      {pages.map((page) => (
        <Link
          className="home-item home-item--page"
          href={`/s/${page.spaceKey}/${page.id}`}
          key={page.id}
        >
          <FileText aria-hidden="true" className="nav-icon" />
          <span className="home-title">{page.title}</span>
          <span className="home-when">{relativeTime(page.updatedAt, locale)}</span>
        </Link>
      ))}
    </div>
  );
}
