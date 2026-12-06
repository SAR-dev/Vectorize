"use client";

import { Avatar, Badge, Button, Card, EmptyState } from "@app/ui";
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
import { IssueStatusBadge } from "@/components/issue-inline-fields";
import { useStarredProjects } from "@/lib/use-starred";
import "./space-card.css";
import "./home.css";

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
    return <Layers aria-hidden="true" className="size-4 shrink-0 issue-type issue-type--epic" />;
  }
  return <CheckSquare aria-hidden="true" className="size-4 shrink-0 issue-type" />;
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
      <EmptyState
        description={emptyCopy}
        icon={<Inbox aria-hidden="true" className="size-4 shrink-0" />}
        title={empty}
      />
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
          <span className="home-issue-key font-[family-name:var(--font-mono)]">{issue.key}</span>
          <span className="home-title">{issue.title}</span>
          <span className="home-meta">
            <IssueStatusBadge status={{ category: issue.statusCategory, name: issue.status }} />
            {issue.dueDate ? (
              <Badge title={t("dueSoon")} variant="warning">
                <CalendarClock aria-hidden="true" />
                {new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(
                  new Date(`${issue.dueDate}T00:00:00`),
                )}
              </Badge>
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
          <Card className="col-span-full p-[var(--space-6)]">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon">
                  <CalendarClock aria-hidden="true" className="size-4 shrink-0" />
                </span>
                <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {t("dueSoon")}
                </h2>
                <span className="count-pill">{dueSoon.length}</span>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setTab("due")} type="button">
                {home("viewAll")}
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Button>
            </div>
            <IssueList
              empty={t("noDueSoon")}
              emptyCopy={t("noDueSoonCopy")}
              issues={dueSoon.slice(0, 4)}
            />
          </Card>

          <Card className="p-[var(--space-6)]">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <Bell aria-hidden="true" className="size-4 shrink-0" />
                </span>
                <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {t("mentions")}
                </h2>
                <span className="count-pill">{mentions.length}</span>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setTab("mentions")} type="button">
                {home("viewAll")}
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Button>
            </div>
            <MentionsList mentions={mentions.slice(0, 3)} />
          </Card>

          <Card className="p-[var(--space-6)]">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <ListChecks aria-hidden="true" className="size-4 shrink-0" />
                </span>
                <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {t("assignedToMe")}
                </h2>
                <span className="count-pill">{assigned.length}</span>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setTab("assigned")} type="button">
                {home("viewAll")}
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Button>
            </div>
            <IssueList
              empty={home("noIssuesTitle")}
              emptyCopy={home("noIssuesCopy")}
              issues={assigned.slice(0, 5)}
            />
          </Card>

          <Card className="col-span-full p-[var(--space-6)]">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <Clock3 aria-hidden="true" className="size-4 shrink-0" />
                </span>
                <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {home("recentActivity")}
                </h2>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link href="/notifications">
                  {home("viewAll")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <ActivityList activity={activity.slice(0, 6)} locale={locale} />
          </Card>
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
          <EmptyState
            action={
              <Button asChild size="sm" variant="primary">
                <Link href="/projects">{t("openProject")}</Link>
              </Button>
            }
            description={t("noStarredCopy")}
            icon={<Star aria-hidden="true" className="size-4 shrink-0" />}
            title={t("noStarred")}
          />
        ) : (
          <div className="space-grid">
            {starredProjects.map((project) => (
              <Link className="space-card" href={`/p/${project.key}`} key={project.id}>
                <div className="space-card-head">
                  <span className="space-card-icon">
                    <Star aria-hidden="true" className="size-4 shrink-0" />
                  </span>
                </div>
                <div>
                  <h2 className="space-card-title">{project.name}</h2>
                  {project.description ? (
                    <p className="space-card-copy">{project.description}</p>
                  ) : null}
                </div>
                <div className="space-card-foot">
                  <span className="font-[family-name:var(--font-mono)]">{project.key}</span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        )
      ) : null}

      {tab === "recent" ? (
        <div className="home-feed home-feed--two">
          <Card className="p-[var(--space-6)]">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <Clock3 aria-hidden="true" className="size-4 shrink-0" />
                </span>
                <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {t("recentlyUpdated")}
                </h2>
              </div>
            </div>
            <IssueList empty={t("noRecent")} emptyCopy={t("noRecentCopy")} issues={recent} />
          </Card>
          <Card className="p-[var(--space-6)]">
            <div className="card-head">
              <div className="card-heading">
                <span className="card-icon card-icon--neutral">
                  <FileText aria-hidden="true" className="size-4 shrink-0" />
                </span>
                <h2 className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {home("recentPages")}
                </h2>
              </div>
            </div>
            <PageList pages={pages} />
          </Card>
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
      <EmptyState
        description={t("noMentionsCopy")}
        icon={<Bell aria-hidden="true" className="size-4 shrink-0" />}
        title={t("noMentions")}
      />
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
      <EmptyState
        description={home("noActivityCopy")}
        icon={<Inbox aria-hidden="true" className="size-4 shrink-0" />}
        title={home("noActivity")}
      />
    );
  }

  return (
    <div className="home-list">
      {activity.map((item) => (
        <div className="home-item" key={item.id}>
          <Avatar name={item.actorName} size="sm" userId={item.actorId} />
          <span className="home-actor">{item.actorName}</span>
          <Badge>{item.type.replaceAll("_", " ")}</Badge>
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
      <EmptyState
        description={home("noPagesCopy")}
        icon={<FileText aria-hidden="true" className="size-4 shrink-0" />}
        title={home("noPages")}
      />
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
          <FileText aria-hidden="true" className="size-4 shrink-0" />
          <span className="home-title">{page.title}</span>
          <span className="home-when">{relativeTime(page.updatedAt, locale)}</span>
        </Link>
      ))}
    </div>
  );
}
