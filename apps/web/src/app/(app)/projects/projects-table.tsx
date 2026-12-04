"use client";

import { Search, Star } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { projectInitial, projectMarkClass } from "@/lib/project-mark";
import { useStarredProjects } from "@/lib/use-starred";

export type ProjectRowData = {
  key: string;
  name: string;
  access: "view" | "edit" | "private";
  member: boolean;
  openIssueCount: number;
  lastActivityAt: string;
};

type Filter = "all" | "workspace" | "private" | "mine";

function relativeTime(iso: string, locale: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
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

export function ProjectsTable({ rows }: { rows: ProjectRowData[] }) {
  const t = useTranslations("projects");
  const issuesT = useTranslations("issues");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"all" | "starred" | "recent">("all");
  const { isStarred, toggle } = useStarredProjects();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (filter === "workspace" && row.access === "private") {
        return false;
      }
      if (filter === "private" && row.access !== "private") {
        return false;
      }
      if (filter === "mine" && !row.member) {
        return false;
      }
      if (q && !`${row.key} ${row.name}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (view === "starred") {
      return filtered.filter((row) => isStarred(row.key));
    }
    if (view === "recent") {
      return filtered
        .slice()
        .sort((left, right) => right.lastActivityAt.localeCompare(left.lastActivityAt));
    }
    return filtered;
  }, [rows, query, filter, view, isStarred]);

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: t("filterAll") },
    { id: "workspace", label: t("filterWorkspace") },
    { id: "private", label: t("filterPrivate") },
    { id: "mine", label: t("filterMine") },
  ];

  function accessLabel(access: ProjectRowData["access"]): string {
    if (access === "view") {
      return t("roleView");
    }
    if (access === "edit") {
      return t("roleEdit");
    }
    return t("rolePrivate");
  }

  function clear() {
    setQuery("");
    setFilter("all");
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-start">
          <fieldset aria-label={t("title")} className="segmented">
            <button aria-pressed={view === "all"} onClick={() => setView("all")} type="button">
              {t("filterAll")}
            </button>
            <button
              aria-pressed={view === "starred"}
              onClick={() => setView("starred")}
              type="button"
            >
              {issuesT("starred")}
            </button>
            <button
              aria-pressed={view === "recent"}
              onClick={() => setView("recent")}
              type="button"
            >
              {issuesT("recentlyUpdated")}
            </button>
          </fieldset>
          <label className="search-field">
            <span className="visually-hidden">{t("searchPlaceholder")}</span>
            <Search aria-hidden="true" className="nav-icon" />
            <input
              className="input"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              type="search"
              value={query}
            />
          </label>
          <fieldset aria-label={t("title")} className="segmented">
            {filters.map((item) => (
              <button
                aria-pressed={filter === item.id}
                key={item.id}
                onClick={() => setFilter(item.id)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </fieldset>
        </div>
        <span className="toolbar-summary">
          {visible.length} / {rows.length}
        </span>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t("colKey")}</th>
              <th scope="col">{t("colName")}</th>
              <th scope="col">{t("colAccess")}</th>
              <th scope="col">{t("colOpen")}</th>
              <th scope="col">{t("colUpdated")}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.key}>
                <td className="mono subtle">{row.key}</td>
                <td>
                  <div className="row" style={{ gap: "var(--space-2)", flexWrap: "nowrap" }}>
                    <Link className="table-project" href={`/p/${row.key}`}>
                      <span
                        aria-hidden="true"
                        className={`project-mark ${projectMarkClass(row.key)}`}
                      >
                        {projectInitial(row.name)}
                      </span>
                      <span className="table-project-name">
                        <strong>{row.name}</strong>
                      </span>
                    </Link>
                    <button
                      aria-label={
                        isStarred(row.key) ? issuesT("unstarProject") : issuesT("starProject")
                      }
                      className={
                        isStarred(row.key) ? "project-star project-star--active" : "project-star"
                      }
                      onClick={() => toggle(row.key)}
                      type="button"
                    >
                      <Star
                        aria-hidden="true"
                        className="nav-icon"
                        fill={isStarred(row.key) ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                </td>
                <td>
                  <span className={`badge ${row.access === "edit" ? "badge--accent" : ""}`}>
                    {accessLabel(row.access)}
                  </span>
                </td>
                <td className="mono">{row.openIssueCount}</td>
                <td className="subtle" suppressHydrationWarning>
                  {relativeTime(row.lastActivityAt, locale)}
                </td>
              </tr>
            ))}

            {visible.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div
                    className="row"
                    style={{
                      justifyContent: "center",
                      padding: "var(--space-7)",
                      gap: "var(--space-4)",
                    }}
                  >
                    <strong>{t("noResults")}</strong>
                    <button className="btn btn--sm" onClick={clear} type="button">
                      {t("clearSearch")}
                    </button>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
