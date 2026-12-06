"use client";

import { type IssueQuery, parseQuery, QueryParseError, serializeQuery } from "@app/core/query";
import { Badge, Button, Checkbox, Input, Select, Toast } from "@app/ui";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { AlertTriangle, ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { customFieldValueLabel } from "@/components/custom-field-input";
import { AssigneeMenu, PriorityMenu, StatusMenu } from "@/components/issue-inline-fields";
import { NewIssueDialog } from "@/components/new-issue-dialog";
import type {
  IssueRow,
  ProjectFieldRow,
  ProjectHeader,
  ProjectLabel,
  ProjectMember,
  ProjectSprint,
  ProjectStatus,
} from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import { useProjectEvents } from "@/lib/use-project-events";
import { IssueDetailPanel } from "./issue-detail-panel";
import {
  type Cursor,
  formatDate,
  formatDay,
  type GroupKey,
  groupIssues,
  isOverdue,
  type ListFields,
  type SavedFilter,
  type SortKey,
  typeKey,
} from "./issue-list-helpers";
import {
  AdvancedFilter,
  FieldsMenu,
  GroupByToolbar,
  IssueRows,
  IssueTableHead,
  ListEmptyState,
  ListPageHeader,
  LoadMoreBar,
  QueryMessages,
  QuickCreateBar,
  QuickFilterControls,
  SavedFilterChip,
  SavedFilterSchedule,
  TypeIcon,
} from "./issue-list-parts";

export function IssueListPage({
  project,
  statuses,
  members,
  labels,
  sprints,
  customFields,
  initialIssues,
  initialCursor,
  initialIssueId,
  initialQuery = "",
  initialCreateOpen = false,
  currentUserId,
  canComment,
  canEdit,
}: {
  project: ProjectHeader;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  customFields: ProjectFieldRow[];
  initialIssues: IssueRow[];
  initialCursor: Cursor;
  initialIssueId?: string | null;
  initialQuery?: string;
  initialCreateOpen?: boolean;
  currentUserId: string;
  canComment: boolean;
  canEdit: boolean;
}) {
  const t = useTranslations("issues");
  const customFieldsText = useTranslations("customFields");
  const [items, setItems] = useState(initialIssues);
  const [cursor, setCursor] = useState(initialCursor);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [queryText, setQueryText] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [ast, setAst] = useState<IssueQuery>(() => {
    if (!initialQuery) {
      return { terms: [] };
    }

    try {
      return parseQuery(initialQuery);
    } catch {
      return { terms: [] };
    }
  });
  const [parseError, setParseError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [createOpen, setCreateOpen] = useState(initialCreateOpen);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(initialIssueId ?? null);
  const [quickStatus, setQuickStatus] = useState("");
  const [quickPriority, setQuickPriority] = useState("");
  const [quickType, setQuickType] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [fields, setFields] = useState<ListFields>({
    assignee: true,
    priority: true,
    due: true,
    updated: true,
  });
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
  const [subscriptions, setSubscriptions] = useState<Record<string, string>>({});
  const [scheduleHours, setScheduleHours] = useState<Record<string, number>>({});
  const [scheduleWeekdays, setScheduleWeekdays] = useState<Record<string, number>>({});
  const [filterName, setFilterName] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkAssignee, setBulkAssignee] = useState("");
  const [bulkPriority, setBulkPriority] = useState("");
  const [sort, setSort] = useState<SortKey>("updated");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [groupBy, setGroupBy] = useState<GroupKey>("none");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickPending, setQuickPending] = useState(false);
  const [hasRequiredFields, setHasRequiredFields] = useState(false);
  const [visibleCustomFields, setVisibleCustomFields] = useState<Set<string>>(new Set());
  const tableRef = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const activeCustomFields = customFields.filter((field) => !field.archivedAt);
  const visibleCustomFieldDefs = activeCustomFields.filter((field) =>
    visibleCustomFields.has(field.id),
  );

  useEffect(() => {
    let cancelled = false;
    void trpc.projects.fields
      .query({ projectId: project.id })
      .then((rows) => {
        if (!cancelled) {
          setHasRequiredFields(rows.some((field) => !field.archivedAt && field.required));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [project.id]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const load = useCallback(
    async (
      query: string,
      nextCursor: Cursor,
      append: boolean,
      nextSort: SortKey = sort,
      nextDirection: "asc" | "desc" = direction,
      preserveSelection = false,
    ) => {
      setLoading(true);
      setError(null);

      try {
        const [result, links] = await Promise.all([
          trpc.issues.list.query({
            projectId: project.id,
            query: query || undefined,
            limit: 50,
            cursor: nextCursor,
            sort: nextSort,
            direction: nextDirection,
          }),
          trpc.issues.timelineLinks.query({ projectId: project.id }),
        ]);

        setItems((current) => (append ? [...current, ...result.items] : result.items));
        setCursor(result.nextCursor);
        setAppliedQuery(query);
        setBlockedIds(new Set(links.map((l) => l.targetId)));
        if (!append && !preserveSelection) {
          setSelectedIds(new Set());
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Could not load issues");
      } finally {
        setLoading(false);
      }
    },
    [project.id, sort, direction],
  );

  useProjectEvents(project.id, () => {
    void load(appliedQuery, null, false, sort, direction, true);
  });

  function updateQuery(value: string) {
    setQueryText(value);

    try {
      setAst(parseQuery(value));
      setParseError(null);
    } catch (queryError) {
      setAst({ terms: [] });
      setParseError(queryError instanceof QueryParseError ? queryError.message : "Invalid filter");
    }
  }

  function applyQuery() {
    if (parseError) {
      return;
    }

    void load(queryText, null, false);
  }

  function applyQuick(next: {
    status?: string;
    priority?: string;
    type?: string;
    onlyMine?: boolean;
  }) {
    const merged = {
      status: next.status ?? quickStatus,
      priority: next.priority ?? quickPriority,
      type: next.type ?? quickType,
      onlyMine: next.onlyMine ?? onlyMine,
    };
    setQuickStatus(merged.status);
    setQuickPriority(merged.priority);
    setQuickType(merged.type);
    setOnlyMine(merged.onlyMine);

    const parts: string[] = [];
    if (merged.onlyMine) {
      parts.push("assignee:me");
    }
    if (merged.status) {
      parts.push(`status:"${merged.status}"`);
    }
    if (merged.priority) {
      parts.push(`priority:${merged.priority}`);
    }
    if (merged.type) {
      parts.push(`type:${merged.type}`);
    }
    const text = parts.join(" ");
    updateQuery(text);
    void load(text, null, false);
  }

  function removeTerm(index: number) {
    const next = { terms: ast.terms.filter((_, termIndex) => termIndex !== index) };
    const text = serializeQuery(next);
    setAst(next);
    setQueryText(text);
    setParseError(null);
    void load(text, null, false);
  }

  useEffect(() => {
    let cancelled = false;

    void Promise.all([
      trpc.filters.list.query({ projectId: project.id }),
      trpc.filters.subscriptions.query({ projectId: project.id }),
    ])
      .then(([rows, subscriptionRows]) => {
        if (!cancelled) {
          setSavedFilters(rows);
          setSubscriptions(
            Object.fromEntries(subscriptionRows.map((row) => [row.filterId, row.cadence])),
          );
          setScheduleHours(
            Object.fromEntries(subscriptionRows.map((row) => [row.filterId, row.deliveryHour])),
          );
          setScheduleWeekdays(
            Object.fromEntries(subscriptionRows.map((row) => [row.filterId, row.deliveryWeekday])),
          );
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [project.id]);

  async function saveCurrentFilter() {
    if (!filterName.trim()) {
      return;
    }

    try {
      await trpc.filters.create.mutate({
        projectId: project.id,
        name: filterName,
        query: queryText,
      });
      setFilterName("");
      setSavedFilters(await trpc.filters.list.query({ projectId: project.id }));
    } catch (filterError) {
      setError(filterError instanceof Error ? filterError.message : "Could not save the filter");
    }
  }

  async function removeSavedFilter(id: string) {
    try {
      await trpc.filters.delete.mutate({ id });
      setSavedFilters(await trpc.filters.list.query({ projectId: project.id }));
    } catch (filterError) {
      setError(filterError instanceof Error ? filterError.message : "Could not remove the filter");
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if (typing || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === "c") {
        event.preventDefault();
        setCreateOpen(true);
        return;
      }

      if (event.key === "j" || event.key === "k") {
        event.preventDefault();
        setSelectedIssueId((current) => {
          const index = current ? items.findIndex((issue) => issue.id === current) : -1;
          const nextIndex =
            event.key === "j"
              ? Math.min(items.length - 1, index + 1)
              : Math.max(0, index <= 0 ? 0 : index - 1);
          return items[nextIndex]?.id ?? current;
        });
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [items]);

  async function runBulk(patch: {
    statusId?: string;
    assigneeId?: string | null;
    priority?: "lowest" | "low" | "medium" | "high" | "highest";
    delete?: boolean;
  }) {
    if (selectedIds.size === 0) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await trpc.issues.bulk.mutate({
        issueIds: [...selectedIds],
        ...patch,
      });
      setSelectedIds(new Set());
      setBulkStatus("");
      setBulkAssignee("");
      setBulkPriority("");
      await load(appliedQuery, null, false);
    } catch (bulkError) {
      setError(bulkError instanceof Error ? bulkError.message : "Could not update the issues");
    } finally {
      setLoading(false);
    }
  }

  async function importCsv(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setImporting(true);
    setToast(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(`/api/projects/${project.key}/issues/import`, {
        method: "POST",
        body: form,
      });
      const result = (await response.json()) as { imported?: number; error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "Could not import the CSV");
      }
      setToast(t("imported", { count: result.imported ?? 0 }));
      await load(appliedQuery, null, false);
    } catch (importError) {
      setToast(importError instanceof Error ? importError.message : t("importError"));
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  }

  async function quickCreate() {
    if (!quickTitle.trim() || quickPending) {
      return;
    }

    setQuickPending(true);
    setError(null);

    try {
      await trpc.issues.create.mutate({
        projectId: project.id,
        type: "task",
        title: quickTitle.trim(),
        statusId: statuses.find((status) => status.isInitial)?.id,
        priority: "medium",
      });
      setQuickTitle("");
      await load(appliedQuery, null, false);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the issue");
    } finally {
      setQuickPending(false);
    }
  }

  async function inlineUpdate(
    issue: IssueRow,
    patch: {
      assigneeId?: string | null;
      priority?: IssueRow["priority"];
    },
  ) {
    setError(null);

    try {
      await trpc.issues.update.mutate({
        issueId: issue.id,
        version: issue.version,
        ...patch,
      });
      await load(appliedQuery, null, false);
    } catch (updateError) {
      setToast(updateError instanceof Error ? updateError.message : "Could not update the issue");
    }
  }

  async function inlineStatus(issue: IssueRow, statusId: string) {
    if (statusId === issue.status.id) {
      return;
    }

    setError(null);

    try {
      await trpc.issues.transition.mutate({ issueId: issue.id, toStatusId: statusId });
      await load(appliedQuery, null, false);
    } catch (transitionError) {
      setToast(
        transitionError instanceof Error ? transitionError.message : "Could not move the issue",
      );
    }
  }

  function onIssueCreated(issueId: string, open: boolean) {
    void load(appliedQuery, null, false);
    if (open) {
      setSelectedIssueId(issueId);
    }
  }

  const rowVirtualizer = useWindowVirtualizer({
    count: groupBy === "none" ? items.length : 0,
    estimateSize: () => 48,
    overscan: 10,
    scrollMargin: tableRef.current?.offsetTop ?? 0,
  });
  const virtualRows = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    if (groupBy !== "none" || !cursor || loading || items.length === 0) {
      return;
    }

    const last = virtualRows.at(-1);
    if (last && last.index >= items.length - 3) {
      void load(appliedQuery, cursor, true);
    }
  }, [virtualRows, groupBy, cursor, loading, items.length, appliedQuery, load]);

  const groups = useMemo(
    () => groupIssues(items, groupBy, sprints, t),
    [items, groupBy, sprints, t],
  );

  function sortHeader(key: SortKey, label: string) {
    const active = sort === key;

    return (
      <button
        className="inline-flex cursor-pointer items-center gap-[var(--space-1)] border-0 bg-transparent p-0 tracking-[inherit] text-inherit"
        onClick={() => {
          const nextDirection = active && direction === "desc" ? "asc" : "desc";
          setSort(key);
          setDirection(nextDirection);
          void load(appliedQuery, null, false, key, nextDirection);
        }}
        type="button"
      >
        {label}
        {active ? (
          direction === "asc" ? (
            <ArrowUp className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <ArrowDown className="size-4 shrink-0" aria-hidden="true" />
          )
        ) : (
          <ChevronsUpDown className="size-4 shrink-0" aria-hidden="true" />
        )}
      </button>
    );
  }

  function renderRow(
    issue: IssueRow,
    style?: React.CSSProperties,
    virtual?: { index: number; measure: (node: HTMLElement | null) => void },
  ) {
    return (
      <div
        className="flex min-w-[860px] items-center border-t border-line-subtle bg-surface pl-[var(--space-5)] transition-colors hover:bg-subtle"
        data-index={virtual?.index}
        data-testid="issue-row"
        key={issue.id}
        ref={virtual?.measure}
        style={style}
      >
        <span className="flex items-center justify-center">
          {canEdit ? (
            <Checkbox
              aria-label={issue.key}
              checked={selectedIds.has(issue.id)}
              onChange={(event) => {
                setSelectedIds((current) => {
                  const next = new Set(current);
                  if (event.target.checked) {
                    next.add(issue.id);
                  } else {
                    next.delete(issue.id);
                  }
                  return next;
                });
              }}
            />
          ) : null}
        </span>
        <div className="flex min-h-[48px] w-full cursor-pointer items-center gap-[var(--space-3)] pr-[var(--space-5)] text-left text-inherit">
          <button
            className="w-[76px] shrink-0 cursor-pointer border-0 bg-transparent p-0 text-left font-[family-name:var(--font-mono)] text-fg-subtle hover:text-accent"
            onClick={() => setSelectedIssueId(issue.id)}
            type="button"
          >
            {issue.key}
          </button>
          <span className="w-20 shrink-0">
            <span className="type-chip" title={t(typeKey(issue.type))}>
              <TypeIcon type={issue.type} />
              {t(typeKey(issue.type))}
            </span>
          </span>
          <span className="min-w-[160px] flex-1 font-[number:var(--weight-medium)]">
            <button
              className="cursor-pointer border-0 bg-transparent p-0 text-left text-inherit hover:text-accent"
              onClick={() => setSelectedIssueId(issue.id)}
              type="button"
            >
              {issue.title}
            </button>
            {blockedIds.has(issue.id) ? (
              <Badge className="mt-[var(--space-1)]" title={t("blocked")} variant="warning">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                {t("blocked")}
              </Badge>
            ) : null}
            {issue.labels.length > 0 ? (
              <span className="flex flex-wrap items-center gap-[var(--space-2)] mt-[var(--space-1)]">
                {issue.labels.slice(0, 3).map((label) => (
                  <Badge key={label.id} style={{ color: label.color ?? undefined }}>
                    {label.name}
                  </Badge>
                ))}
              </span>
            ) : null}
          </span>
          <span className="w-[120px] shrink-0">
            <StatusMenu
              canEdit={canEdit}
              issue={issue}
              onChange={(statusId) => void inlineStatus(issue, statusId)}
            />
          </span>
          {fields.assignee ? (
            <span className="w-[120px] shrink-0">
              <AssigneeMenu
                canEdit={canEdit}
                issue={issue}
                members={members}
                onChange={(assigneeId) => void inlineUpdate(issue, { assigneeId })}
              />
            </span>
          ) : null}
          {fields.priority ? (
            <span className="w-[76px] shrink-0">
              <PriorityMenu
                canEdit={canEdit}
                issue={issue}
                onChange={(priority) => void inlineUpdate(issue, { priority })}
              />
            </span>
          ) : null}
          {fields.due ? (
            <span
              className={
                isOverdue(issue.dueDate)
                  ? "w-[84px] shrink-0 font-[number:var(--weight-medium)] text-danger"
                  : "w-[84px] shrink-0 text-fg-subtle"
              }
            >
              {issue.dueDate ? formatDay(issue.dueDate) : "—"}
            </span>
          ) : null}
          {fields.updated ? (
            <span className="w-[76px] shrink-0 text-fg-subtle">{formatDate(issue.updatedAt)}</span>
          ) : null}
          {visibleCustomFieldDefs.map((field) => {
            const value =
              issue.fieldValues.find((entry) => entry.field.id === field.id)?.value ?? null;
            const label = customFieldValueLabel(field, value, members);
            return (
              <span
                className="w-[120px] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap"
                key={field.id}
                title={label}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <>
      <ListPageHeader
        canEdit={canEdit}
        importing={importing}
        importRef={importRef}
        onImport={(event) => void importCsv(event)}
        onCreate={() => setCreateOpen(true)}
        project={project}
        t={t}
      />

      <div className="mb-[var(--space-3)] flex flex-wrap items-center gap-[var(--space-3)]">
        <QuickFilterControls
          applyQuick={applyQuick}
          onlyMine={onlyMine}
          quickPriority={quickPriority}
          quickStatus={quickStatus}
          quickType={quickType}
          statuses={statuses}
          t={t}
        />
        <FieldsMenu
          activeCustomFields={activeCustomFields}
          customFieldsText={customFieldsText}
          fields={fields}
          setFields={setFields}
          setVisibleCustomFields={setVisibleCustomFields}
          t={t}
          visibleCustomFields={visibleCustomFields}
        />
        <span className="text-[length:var(--text-xs)] tabular-nums text-fg-subtle">
          {t("issueCount", { count: items.length })}
        </span>
      </div>

      <AdvancedFilter
        applyQuery={applyQuery}
        loading={loading}
        onClear={() => {
          updateQuery("");
          void load("", null, false);
        }}
        parseError={parseError}
        queryText={queryText}
        t={t}
        updateQuery={updateQuery}
      />

      <QueryMessages onRemove={removeTerm} parseError={parseError} terms={ast.terms} />

      <div className="mb-[var(--space-4)] flex flex-wrap items-center gap-[var(--space-2)]">
        <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
          {t("savedFilters")}
        </span>
        {savedFilters.map((filter) => (
          <SavedFilterChip
            currentUserId={currentUserId}
            filter={filter}
            key={filter.id}
            onApply={(query) => {
              updateQuery(query);
              void load(query, null, false);
            }}
            projectId={project.id}
            removeSavedFilter={removeSavedFilter}
            schedule={
              <SavedFilterSchedule
                currentUserId={currentUserId}
                filter={filter}
                scheduleHours={scheduleHours}
                scheduleWeekdays={scheduleWeekdays}
                setScheduleHours={setScheduleHours}
                setScheduleWeekdays={setScheduleWeekdays}
                setSubscriptions={setSubscriptions}
                subscriptions={subscriptions}
                t={t}
              />
            }
            setSavedFilters={setSavedFilters}
            t={t}
          />
        ))}
        <Input
          className="w-[180px] h-[var(--control-sm)] text-[length:var(--text-xs)]"
          onChange={(event) => setFilterName(event.target.value)}
          placeholder={t("filterName")}
          value={filterName}
        />
        <Button
          disabled={!filterName.trim() || Boolean(parseError)}
          onClick={() => void saveCurrentFilter()}
          size="sm"
          type="button"
          variant="secondary"
        >
          {t("saveFilter")}
        </Button>
      </div>

      {error ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {toast ? (
        <Toast role="alert" tone="danger">
          {toast}
        </Toast>
      ) : null}

      {canEdit && selectedIds.size > 0 ? (
        <div
          className="mb-[var(--space-3)] flex flex-wrap items-center gap-[var(--space-2)] rounded-md border border-line bg-surface p-[var(--space-3)]"
          data-testid="bulk-bar"
        >
          <strong>{t("bulkSelected", { count: selectedIds.size })}</strong>
          <Select
            aria-label={t("bulkStatus")}
            onChange={(event) => setBulkStatus(event.target.value)}
            value={bulkStatus}
          >
            <option value="">{t("bulkStatus")}</option>
            {statuses.map((status) => (
              <option key={status.id} value={status.id}>
                {status.name}
              </option>
            ))}
          </Select>
          <Button
            disabled={loading || !bulkStatus}
            onClick={() => void runBulk({ statusId: bulkStatus })}
            size="sm"
            type="button"
            variant="secondary"
          >
            {t("bulkApply")}
          </Button>
          <Select
            aria-label={t("bulkAssignee")}
            onChange={(event) => setBulkAssignee(event.target.value)}
            value={bulkAssignee}
          >
            <option value="">{t("bulkAssignee")}</option>
            <option value="__none__">{t("unassigned")}</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </Select>
          <Button
            disabled={loading || !bulkAssignee}
            onClick={() =>
              void runBulk({
                assigneeId: bulkAssignee === "__none__" ? null : bulkAssignee,
              })
            }
            size="sm"
            type="button"
            variant="secondary"
          >
            {t("bulkApply")}
          </Button>
          <Select
            aria-label={t("bulkPriority")}
            onChange={(event) => setBulkPriority(event.target.value)}
            value={bulkPriority}
          >
            <option value="">{t("bulkPriority")}</option>
            <option value="lowest">{t("priorityLowest")}</option>
            <option value="low">{t("priorityLow")}</option>
            <option value="medium">{t("priorityMedium")}</option>
            <option value="high">{t("priorityHigh")}</option>
            <option value="highest">{t("priorityHighest")}</option>
          </Select>
          <Button
            disabled={loading || !bulkPriority}
            onClick={() =>
              void runBulk({
                priority: bulkPriority as "lowest" | "low" | "medium" | "high" | "highest",
              })
            }
            size="sm"
            type="button"
            variant="secondary"
          >
            {t("bulkApply")}
          </Button>
          <Button
            disabled={loading}
            onClick={() => {
              if (window.confirm(t("confirmBulkDelete", { count: selectedIds.size }))) {
                void runBulk({ delete: true });
              }
            }}
            size="sm"
            type="button"
            variant="ghost"
          >
            {t("bulkDelete")}
          </Button>
          <Button
            onClick={() => {
              setSelectedIds(new Set());
              setBulkStatus("");
              setBulkAssignee("");
              setBulkPriority("");
            }}
            size="sm"
            type="button"
            variant="ghost"
          >
            {t("bulkClear")}
          </Button>
        </div>
      ) : null}

      {items.length === 0 ? (
        <ListEmptyState
          appliedQuery={appliedQuery}
          canEdit={canEdit}
          onClear={() => {
            updateQuery("");
            void load("", null, false);
          }}
          onCreate={() => setCreateOpen(true)}
          t={t}
        />
      ) : (
        <>
          <GroupByToolbar
            count={items.length}
            groupBy={groupBy}
            onGroupByChange={setGroupBy}
            t={t}
          />

          <div
            className="overflow-x-auto rounded-xl border border-line-subtle bg-surface shadow-[var(--shadow-sm)]"
            ref={tableRef}
          >
            <IssueTableHead
              canEdit={canEdit}
              fields={fields}
              items={items}
              selectedIds={selectedIds}
              setSelectedIds={setSelectedIds}
              sortHeader={sortHeader}
              t={t}
              visibleCustomFieldDefs={visibleCustomFieldDefs}
            />

            <IssueRows
              groupBy={groupBy}
              groups={groups}
              items={items}
              measure={(node) => rowVirtualizer.measureElement(node)}
              renderRow={renderRow}
              scrollMargin={rowVirtualizer.options.scrollMargin}
              totalSize={rowVirtualizer.getTotalSize()}
              virtualRows={virtualRows}
            />
          </div>
        </>
      )}

      {groupBy === "none" ? (
        <QuickCreateBar
          hasRequiredFields={hasRequiredFields}
          onOpenCreate={() => setCreateOpen(true)}
          onQuickCreate={() => void quickCreate()}
          onQuickTitleChange={setQuickTitle}
          quickPending={quickPending}
          quickTitle={quickTitle}
          t={t}
        />
      ) : null}

      {cursor ? (
        <LoadMoreBar
          loading={loading}
          onLoadMore={() => void load(appliedQuery, cursor, true)}
          t={t}
        />
      ) : null}

      <NewIssueDialog
        members={members}
        onClose={() => setCreateOpen(false)}
        onCreated={onIssueCreated}
        open={createOpen}
        projectId={project.id}
        sprints={sprints}
        statuses={statuses}
      />

      {selectedIssueId ? (
        <IssueDetailPanel
          canComment={canComment}
          canEdit={canEdit}
          from="list"
          labels={labels}
          members={members}
          onChanged={() => void load(appliedQuery, null, false)}
          onClose={() => setSelectedIssueId(null)}
          issueId={selectedIssueId}
          returnTo={`/p/${project.key}/list?issue=${selectedIssueId}${
            appliedQuery ? `&query=${encodeURIComponent(appliedQuery)}` : ""
          }`}
          sprints={sprints}
          statuses={statuses}
        />
      ) : null}
    </>
  );
}
