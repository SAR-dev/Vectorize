"use client";

import {
  Button,
  Card,
  EmptyState,
  Field,
  FieldLabel,
  Input,
  PageHeader,
  Select,
  ToggleGroup,
  ToggleGroupItem,
} from "@app/ui";
import { Bug, CheckSquare, FileText, Layers, ListTree, Search } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LoadingOverlay } from "@/components/loading-overlay";
import { trpc } from "@/lib/trpc";
import "./search.css";

type SearchResult = Awaited<ReturnType<typeof trpc.search.run.query>>["items"][number];
type ProjectOption = Awaited<ReturnType<typeof trpc.projects.list.query>>[number];
type SpaceOption = Awaited<ReturnType<typeof trpc.spaces.list.query>>[number];
type MemberOption = Awaited<ReturnType<typeof trpc.projects.members.query>>[number];

const SEARCH_DEBOUNCE_MS = 150;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function TypeIcon({ type }: { type: string }) {
  if (type === "bug") {
    return <Bug className="size-4 shrink-0 issue-type issue-type--bug" aria-hidden="true" />;
  }
  if (type === "epic") {
    return <Layers className="size-4 shrink-0 issue-type issue-type--epic" aria-hidden="true" />;
  }
  if (type === "subtask") {
    return <ListTree className="size-4 shrink-0 issue-type" aria-hidden="true" />;
  }
  return <CheckSquare className="size-4 shrink-0 issue-type" aria-hidden="true" />;
}

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  const pattern = useMemo(() => {
    const cleaned = [...new Set(terms.map((term) => term.trim()).filter(Boolean))].sort(
      (left, right) => right.length - left.length,
    );
    if (cleaned.length === 0) {
      return null;
    }

    const source = cleaned.map(escapeRegExp).join("|");
    return {
      splitter: new RegExp(`(${source})`, "giu"),
      tester: new RegExp(`^(?:${source})$`, "iu"),
    };
  }, [terms]);

  const parts = useMemo(() => {
    if (!pattern) {
      return [{ key: "all", text, matched: false }];
    }

    let offset = 0;
    return text.split(pattern.splitter).map((part) => {
      const key = `${offset}:${part}`;
      offset += part.length;
      return { key, text: part, matched: pattern.tester.test(part) };
    });
  }, [pattern, text]);

  return (
    <>
      {parts.map((part) =>
        part.matched ? (
          <mark key={part.key}>{part.text}</mark>
        ) : (
          <span key={part.key}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function SearchPageClient({ initialQuery }: { initialQuery: string }) {
  const t = useTranslations("search");
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<"all" | "issue" | "page">("all");
  const [projectId, setProjectId] = useState("");
  const [spaceId, setSpaceId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [updatedAfter, setUpdatedAfter] = useState("");
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<SearchResult[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [highlightTerms, setHighlightTerms] = useState<string[]>([]);
  const [oneCharacterCjk, setOneCharacterCjk] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [spaces, setSpaces] = useState<SpaceOption[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [mode, setMode] = useState<"basic" | "advanced">("basic");
  const [recent, setRecent] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    try {
      const recentRaw = window.localStorage.getItem("vectorize-recent-searches");
      const savedRaw = window.localStorage.getItem("vectorize-saved-searches");
      setRecent(recentRaw ? (JSON.parse(recentRaw) as string[]) : []);
      setSaved(savedRaw ? (JSON.parse(savedRaw) as string[]) : []);
    } catch {
      // Search history is a convenience; ignore unavailable storage.
    }
  }, []);

  function remember(value: string) {
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    setRecent((current) => {
      const next = [trimmed, ...current.filter((item) => item !== trimmed)].slice(0, 6);
      try {
        window.localStorage.setItem("vectorize-recent-searches", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  function saveSearch() {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    setSaved((current) => {
      const next = [trimmed, ...current.filter((item) => item !== trimmed)].slice(0, 8);
      try {
        window.localStorage.setItem("vectorize-saved-searches", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  useEffect(() => {
    void Promise.all([trpc.projects.list.query(), trpc.spaces.list.query()]).then(
      ([projectRows, spaceRows]) => {
        setProjects(projectRows);
        setSpaces(spaceRows);
      },
    );
  }, []);

  useEffect(() => {
    if (!projectId) {
      setMembers([]);
      setAssigneeId("");
      return;
    }

    let cancelled = false;
    void trpc.projects.members
      .query({ projectId })
      .then((rows) => {
        if (!cancelled) {
          setMembers(rows);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMembers([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const runSearch = useCallback(async () => {
    if (!query.trim()) {
      setItems([]);
      setNextOffset(null);
      setHighlightTerms([]);
      setOneCharacterCjk(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await trpc.search.run.query({
        query,
        types: type === "all" ? undefined : [type],
        projectId: projectId || null,
        spaceId: spaceId || null,
        assigneeId: assigneeId || null,
        updatedAfter: updatedAfter ? `${updatedAfter}T00:00:00.000Z` : null,
        limit: 20,
        offset,
      });

      setItems(result.items);
      setNextOffset(result.nextOffset);
      setHighlightTerms(result.highlightTerms);
      setOneCharacterCjk(result.oneCharacterCjk);
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : t("error"));
      setItems([]);
      setNextOffset(null);
    } finally {
      setLoading(false);
    }
  }, [assigneeId, offset, projectId, query, spaceId, t, type, updatedAfter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void runSearch();
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [runSearch]);

  function updateQuery(value: string) {
    setQuery(value);
    setOffset(0);
  }

  function resultHref(result: SearchResult): string | null {
    if (result.type === "issue" && result.projectKey) {
      return `/p/${result.projectKey}/list?issue=${result.id}`;
    }
    if (result.type === "page" && result.spaceKey) {
      return `/s/${result.spaceKey}/${result.id}`;
    }
    return null;
  }

  return (
    <>
      <PageHeader description={t("subtitle")} title={t("title")} />

      <Card className="col-span-full p-[var(--space-6)]">
        <Field className="mb-[var(--space-5)]">
          <FieldLabel htmlFor="search-query">{t("query")}</FieldLabel>
          <div className="search-input">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-[var(--space-4)] top-1/2 -translate-y-1/2 text-fg-subtle size-4 shrink-0"
            />
            <Input
              className="pl-[calc(var(--space-4)+16px+var(--space-3))]"
              id="search-query"
              onBlur={() => remember(query)}
              onChange={(event) => updateQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  remember(query);
                }
              }}
              placeholder={t("placeholder")}
              type="search"
              value={query}
            />
          </div>
        </Field>

        <div className="search-mode-row">
          <ToggleGroup
            aria-label={t("title")}
            onValueChange={(value) => {
              if (value) {
                setMode(value as "basic" | "advanced");
              }
            }}
            type="single"
            value={mode}
          >
            <ToggleGroupItem value="basic">{t("basicSearch")}</ToggleGroupItem>
            <ToggleGroupItem value="advanced">{t("advancedSearch")}</ToggleGroupItem>
          </ToggleGroup>
          <Button onClick={saveSearch} size="sm" type="button" variant="secondary">
            {t("saveView")}
          </Button>
        </div>

        {!query.trim() && (recent.length > 0 || saved.length > 0) ? (
          <div className="search-history">
            {recent.length > 0 ? (
              <div className="search-history-group">
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {t("recentSearches")}
                </span>
                <div className="chips">
                  {recent.map((item) => (
                    <button
                      className="inline-flex cursor-pointer items-center gap-[var(--space-2)] rounded-full border border-line bg-surface px-[var(--space-3)] py-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted hover:border-line-strong hover:text-fg"
                      key={item}
                      onClick={() => updateQuery(item)}
                      type="button"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {saved.length > 0 ? (
              <div className="search-history-group">
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {t("savedSearches")}
                </span>
                <div className="chips">
                  {saved.map((item) => (
                    <button
                      className="inline-flex cursor-pointer items-center gap-[var(--space-2)] rounded-full border border-line bg-surface px-[var(--space-3)] py-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted hover:border-line-strong hover:text-fg"
                      key={item}
                      onClick={() => updateQuery(item)}
                      type="button"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="grid search-filters">
          <Field className="mb-0">
            <FieldLabel htmlFor="search-type">{t("type")}</FieldLabel>
            <Select
              id="search-type"
              onChange={(event) => {
                setType(event.target.value as "all" | "issue" | "page");
                setOffset(0);
              }}
              value={type}
            >
              <option value="all">{t("all")}</option>
              <option value="issue">{t("issues")}</option>
              <option value="page">{t("pages")}</option>
            </Select>
          </Field>

          <Field className="mb-0">
            <FieldLabel htmlFor="search-project">{t("project")}</FieldLabel>
            <Select
              id="search-project"
              onChange={(event) => {
                setProjectId(event.target.value);
                setSpaceId("");
                setOffset(0);
              }}
              value={projectId}
            >
              <option value="">{t("anyProject")}</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.key} · {project.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field className="mb-0">
            <FieldLabel htmlFor="search-space">{t("space")}</FieldLabel>
            <Select
              disabled={Boolean(projectId)}
              id="search-space"
              onChange={(event) => {
                setSpaceId(event.target.value);
                setOffset(0);
              }}
              value={spaceId}
            >
              <option value="">{t("anySpace")}</option>
              {spaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.key} · {space.name}
                </option>
              ))}
            </Select>
          </Field>

          {mode === "advanced" ? (
            <Field className="mb-0">
              <FieldLabel htmlFor="search-assignee">{t("assignee")}</FieldLabel>
              <Select
                disabled={!projectId}
                id="search-assignee"
                onChange={(event) => {
                  setAssigneeId(event.target.value);
                  setOffset(0);
                }}
                value={assigneeId}
              >
                <option value="">{t("anyone")}</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name ?? member.email}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          {mode === "advanced" ? (
            <Field className="mb-0">
              <FieldLabel htmlFor="search-updated">{t("updatedAfter")}</FieldLabel>
              <Input
                id="search-updated"
                onChange={(event) => {
                  setUpdatedAfter(event.target.value);
                  setOffset(0);
                }}
                type="date"
                value={updatedAfter}
              />
            </Field>
          ) : null}
        </div>

        {oneCharacterCjk ? (
          <p className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-accent-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-accent">
            {t("oneCharacterHint")}
          </p>
        ) : null}
        {error ? (
          <p
            className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </Card>

      {loading ? <LoadingOverlay label={t("searching")} /> : null}

      {!loading && query.trim() && items.length === 0 && !error ? (
        <EmptyState description={t("emptyCopy")} title={t("empty")} />
      ) : null}

      {items.length > 0 ? (
        <div className="list">
          {items.map((result) => {
            const href = resultHref(result);
            return (
              <div
                className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row search-result"
                key={`${result.type}-${result.id}`}
              >
                <div className="search-result-main">
                  <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                    {result.type === "issue" ? (
                      <TypeIcon type={result.issueType ?? "task"} />
                    ) : (
                      <FileText className="size-4 shrink-0" aria-hidden="true" />
                    )}
                    {result.issueKey ? (
                      <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                        {result.issueKey}
                      </span>
                    ) : null}
                    {href ? (
                      <Link className="search-result-title" href={href}>
                        {result.title}
                      </Link>
                    ) : (
                      <strong>{result.title}</strong>
                    )}
                  </div>
                  <p className="text-fg-subtle search-snippet">
                    <Highlighted text={result.snippet} terms={highlightTerms} />
                  </p>
                </div>
                <div className="search-result-meta">
                  <span className="text-fg-subtle">{result.containerName}</span>
                  <span className="text-fg-subtle">
                    {new Date(result.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {items.length > 0 || offset > 0 ? (
        <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-4)] justify-end">
          <Button
            size="sm"
            variant="secondary"
            disabled={offset === 0 || loading}
            onClick={() => setOffset(Math.max(0, offset - 20))}
            type="button"
          >
            {t("previous")}
          </Button>
          <Button
            disabled={nextOffset === null || loading}
            size="sm"
            variant="secondary"
            onClick={() => setOffset(nextOffset ?? offset)}
            type="button"
          >
            {t("next")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
