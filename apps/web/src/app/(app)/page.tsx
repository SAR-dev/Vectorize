import { listIssues, listProjects } from "@app/core";
import { ArrowRight, CheckCircle2, Inbox, Search } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

type AssignedIssue = {
  id: string;
  key: string;
  title: string;
  projectKey: string;
  status: string;
  priority: string;
  updatedAt: string;
};

async function assignedIssues(): Promise<AssignedIssue[]> {
  const auth = await getSessionAuth();
  if (!auth) {
    return [];
  }

  const db = getDb();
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
          priority: issue.priority,
          updatedAt: issue.updatedAt.toISOString(),
        });
      }
    }
  }

  return rows.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, 5);
}

export default async function HomePage() {
  const t = await getTranslations("home");
  const issues = await assignedIssues();

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("subtitle")}</p>
        </div>
        <Link className="btn btn--primary" href="/search">
          <Search className="nav-icon" aria-hidden="true" />
          {t("openSearch")}
        </Link>
      </div>

      <div className="grid">
        <section className="card card--wide">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <span className="badge badge--success">
                <CheckCircle2 className="nav-icon" aria-hidden="true" />
                {t("searchLive")}
              </span>
              <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
                {t("searchTitle")}
              </h2>
              <p className="card-copy">{t("searchCopy")}</p>
            </div>
            <Link className="btn" href="/search?q=%E8%A8%AD%E8%A8%88">
              {t("tryJapanese")}
              <ArrowRight className="nav-icon" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="card">
          <span className="badge badge--accent">{t("knowledge")}</span>
          <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
            {t("spacesTitle")}
          </h2>
          <p className="card-copy">{t("spacesCopy")}</p>
          <div className="row" style={{ marginTop: "var(--space-5)" }}>
            <Link className="btn btn--sm" href="/spaces">
              {t("openSpaces")}
            </Link>
          </div>
        </section>

        <section className="card">
          <span className="badge">{t("contract")}</span>
          <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
            {t("contractTitle")}
          </h2>
          <p className="card-copy">{t("contractCopy")}</p>
          <div className="row" style={{ marginTop: "var(--space-5)" }}>
            <Link className="btn btn--sm" href="/dev/ui">
              {t("tokenGallery")}
            </Link>
          </div>
        </section>

        <section className="card card--wide">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 className="h2" style={{ margin: 0 }}>
              {t("myOpenIssues")}
            </h2>
            <span className="subtle">{t("assigned", { count: issues.length })}</span>
          </div>

          {issues.length === 0 ? (
            <div className="empty" style={{ marginTop: "var(--space-5)" }}>
              <div className="empty-mark">
                <Inbox className="nav-icon" aria-hidden="true" />
              </div>
              <strong>{t("noIssuesTitle")}</strong>
              <p className="card-copy" style={{ maxWidth: 420, marginInline: "auto" }}>
                {t("noIssuesCopy")}
              </p>
            </div>
          ) : (
            <div className="stack" style={{ marginTop: "var(--space-4)" }}>
              {issues.map((issue) => (
                <Link
                  className="list-row"
                  href={`/p/${issue.projectKey}/list?issue=${issue.id}`}
                  key={issue.id}
                >
                  <div className="row">
                    <span className="mono subtle">{issue.key}</span>
                    <strong>{issue.title}</strong>
                  </div>
                  <div className="row">
                    <span className="badge">{issue.status}</span>
                    <span className="subtle">{issue.priority}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="card card--third">
          <div className="row">
            <span className="muted">{t("issueViews")}</span>
          </div>
          <p className="card-copy">{t("issueViewsCopy")}</p>
        </section>
        <section className="card card--third">
          <div className="row">
            <span className="muted">{t("knowledge")}</span>
          </div>
          <p className="card-copy">{t("knowledgeCopy")}</p>
        </section>
        <section className="card card--third">
          <div className="row">
            <span className="muted">{t("migration")}</span>
          </div>
          <p className="card-copy">{t("migrationCopy")}</p>
        </section>
      </div>
    </>
  );
}
