import { listIssues, listNotifications, listPages, listProjects, listSpaces } from "@app/core";
import { buttonVariants, PageHeader } from "@app/ui";
import { Search } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import {
  HomeDashboard,
  type HomeIssue,
  type HomeNotification,
  type HomePageItem,
} from "./home-dashboard";
import "./home.css";

type ResolvedSession = NonNullable<Awaited<ReturnType<typeof getSessionAuth>>>;
type IssueItem = Awaited<ReturnType<typeof listIssues>>["items"][number];

const DAY = 86_400_000;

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
      // Invalid IANA zone — fall back to server time.
    }
  }
  return new Date().getHours();
}

function toHomeIssue(issue: IssueItem, projectKey: string): HomeIssue {
  return {
    id: issue.id,
    key: issue.key,
    title: issue.title,
    projectKey,
    status: issue.status.name,
    statusCategory: issue.status.category,
    priority: issue.priority,
    type: issue.type,
    assigneeId: issue.assignee?.id ?? null,
    dueDate: issue.dueDate,
    updatedAt: issue.updatedAt.toISOString(),
  };
}

async function loadWork(
  db: ReturnType<typeof getDb>,
  auth: ResolvedSession,
): Promise<{
  assigned: HomeIssue[];
  dueSoon: HomeIssue[];
  recent: HomeIssue[];
  mentions: HomeNotification[];
  activity: HomeNotification[];
  pages: HomePageItem[];
  projects: Array<{ id: string; key: string; name: string; description: string | null }>;
}> {
  const projects = await listProjects(db, {
    userId: auth.user.id,
    isInstanceAdmin: auth.user.isAdmin,
  });
  const projectRows = projects.slice(0, 40);

  const issueGroups = await Promise.all(
    projectRows.map(async (project) => {
      const rows: IssueItem[] = [];
      let cursor: Awaited<ReturnType<typeof listIssues>>["nextCursor"] = null;

      for (let pageIndex = 0; pageIndex < 2; pageIndex += 1) {
        const page = await listIssues(db, {
          projectId: project.id,
          actorId: auth.user.id,
          instanceAdmin: auth.user.isAdmin,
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

      return rows.map((issue) => toHomeIssue(issue, project.key));
    }),
  );

  const all = issueGroups.flat();
  const now = Date.now();
  const open = all.filter((issue) => issue.statusCategory !== "done");
  const assigned = open
    .filter((issue) => issue.assigneeId === auth.user.id)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  const dueSoon = open
    .filter((issue) => {
      if (!issue.dueDate) {
        return false;
      }
      return new Date(`${issue.dueDate}T23:59:59`).getTime() <= now + 7 * DAY;
    })
    .sort((left, right) => (left.dueDate ?? "").localeCompare(right.dueDate ?? ""));
  const recent = all
    .slice()
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 20);

  const notifications = await listNotifications(db, { userId: auth.user.id, limit: 60 });
  const toNotification = (row: (typeof notifications)[number]): HomeNotification => ({
    id: row.id,
    actorName: row.actorName ?? "System",
    actorId: row.actorId ?? row.id,
    type: row.type,
    projectKey: row.projectKey,
    issueNumber: row.issueNumber,
    issueId: row.issueId,
    spaceKey: row.spaceKey,
    pageId: row.pageId,
    pageTitle: row.pageTitle,
    createdAt: row.createdAt.toISOString(),
  });
  const activity = notifications.slice(0, 8).map(toNotification);
  const mentions = notifications
    .filter((row) => row.type.includes("mention"))
    .slice(0, 12)
    .map(toNotification);

  const spaces = await listSpaces(db, {
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  const pageGroups = await Promise.all(
    spaces.slice(0, 12).map(async (space) => {
      const rows = await listPages(db, {
        spaceId: space.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
      });
      return rows.map((page) => ({
        id: page.id,
        spaceKey: space.key,
        title: page.title,
        updatedAt: page.updatedAt.toISOString(),
      }));
    }),
  );
  const pages = pageGroups
    .flat()
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 8);

  return {
    assigned,
    dueSoon,
    recent,
    mentions,
    activity,
    pages,
    projects: projects.map((project) => ({
      id: project.id,
      key: project.key,
      name: project.name,
      description: project.description,
    })),
  };
}

export default async function HomePage() {
  const t = await getTranslations("home");
  const auth = await getSessionAuth();
  const db = getDb();
  const work = auth
    ? await loadWork(db, auth)
    : {
        assigned: [] as HomeIssue[],
        dueSoon: [] as HomeIssue[],
        recent: [] as HomeIssue[],
        mentions: [] as HomeNotification[],
        activity: [] as HomeNotification[],
        pages: [] as HomePageItem[],
        projects: [],
      };

  const name = auth ? (auth.user.name.split(/\s+/)[0] ?? auth.user.name) : "";
  const greeting = t(`greeting${greetingKey(userHour(auth?.user.timezone ?? null))}`, { name });

  return (
    <>
      <PageHeader
        actions={
          <Link className={buttonVariants({ variant: "primary" })} href="/search">
            <Search aria-hidden="true" className="size-4 shrink-0" />
            {t("openSearch")}
          </Link>
        }
        description={t("subtitle")}
        eyebrow={t("title")}
        title={greeting}
      />

      <HomeDashboard
        activity={work.activity}
        assigned={work.assigned}
        dueSoon={work.dueSoon}
        mentions={work.mentions}
        pages={work.pages}
        projects={work.projects}
        recent={work.recent}
      />
    </>
  );
}
