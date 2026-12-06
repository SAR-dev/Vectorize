"use client";

import {
  Badge,
  Button,
  cn,
  IconButton,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToggleGroup,
  ToggleGroupItem,
} from "@app/ui";
import { Search, Star } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { projectInitial, projectMarkClass } from "@/lib/project-mark";
import { useStarredProjects } from "@/lib/use-starred";
import "./projects.css";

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
      <div className="flex flex-wrap items-center justify-between gap-[var(--space-4)] mb-[var(--space-5)]">
        <div className="flex min-w-0 flex-wrap items-center gap-[var(--space-3)]">
          <ToggleGroup
            aria-label={t("title")}
            onValueChange={(value) => {
              if (value) {
                setView(value as typeof view);
              }
            }}
            type="single"
            value={view}
          >
            <ToggleGroupItem value="all">{t("filterAll")}</ToggleGroupItem>
            <ToggleGroupItem value="starred">{issuesT("starred")}</ToggleGroupItem>
            <ToggleGroupItem value="recent">{issuesT("recentlyUpdated")}</ToggleGroupItem>
          </ToggleGroup>
          <label
            className="relative flex w-[min(100%,300px)] items-center"
            htmlFor="projects-search"
          >
            <span className="visually-hidden">{t("searchPlaceholder")}</span>
            <Search
              aria-hidden="true"
              className="absolute left-[var(--space-4)] text-fg-subtle pointer-events-none size-4 shrink-0"
            />
            <Input
              className="pl-[var(--space-8)]"
              id="projects-search"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              type="search"
              value={query}
            />
          </label>
          <ToggleGroup
            aria-label={t("title")}
            onValueChange={(value) => {
              if (value) {
                setFilter(value as Filter);
              }
            }}
            type="single"
            value={filter}
          >
            {filters.map((item) => (
              <ToggleGroupItem key={item.id} value={item.id}>
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <span className="text-[length:var(--text-xs)] tabular-nums text-fg-subtle">
          {visible.length} / {rows.length}
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line-subtle bg-surface shadow-[var(--shadow-sm)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{t("colKey")}</TableHead>
              <TableHead scope="col">{t("colName")}</TableHead>
              <TableHead scope="col">{t("colAccess")}</TableHead>
              <TableHead scope="col">{t("colOpen")}</TableHead>
              <TableHead scope="col">{t("colUpdated")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="font-[family-name:var(--font-mono)] text-fg-subtle">
                  {row.key}
                </TableCell>
                <TableCell>
                  <div
                    className="flex flex-wrap items-center gap-[var(--space-3)]"
                    style={{ gap: "var(--space-2)", flexWrap: "nowrap" }}
                  >
                    <Link className="table-project" href={`/p/${row.key}`}>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-grid size-[var(--space-8)] shrink-0 place-items-center rounded-lg bg-muted text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.02em] text-fg-muted",
                          projectMarkClass(row.key),
                        )}
                      >
                        {projectInitial(row.name)}
                      </span>
                      <span className="table-project-name">
                        <strong>{row.name}</strong>
                      </span>
                    </Link>
                    <IconButton
                      label={isStarred(row.key) ? issuesT("unstarProject") : issuesT("starProject")}
                      onClick={() => toggle(row.key)}
                      size="icon-sm"
                      variant="ghost"
                    >
                      <Star
                        aria-hidden="true"
                        className={isStarred(row.key) ? "text-warning" : undefined}
                        fill={isStarred(row.key) ? "currentColor" : "none"}
                      />
                    </IconButton>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={row.access === "edit" ? "accent" : "neutral"}>
                    {accessLabel(row.access)}
                  </Badge>
                </TableCell>
                <TableCell className="font-[family-name:var(--font-mono)]">
                  {row.openIssueCount}
                </TableCell>
                <TableCell className="text-fg-subtle" suppressHydrationWarning>
                  {relativeTime(row.lastActivityAt, locale)}
                </TableCell>
              </TableRow>
            ))}

            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <div
                    className="flex flex-wrap items-center gap-[var(--space-3)]"
                    style={{
                      justifyContent: "center",
                      padding: "var(--space-7)",
                      gap: "var(--space-4)",
                    }}
                  >
                    <strong>{t("noResults")}</strong>
                    <Button onClick={clear} size="sm" variant="secondary">
                      {t("clearSearch")}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
