"use client";

import { type IssueQuery, serializeQuery } from "@app/core/query";
import {
  Badge,
  Button,
  Checkbox,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  IconButton,
  Input,
  PageHeader,
  Select,
  ToggleGroup,
  ToggleGroupItem,
} from "@app/ui";
import type { VirtualItem } from "@tanstack/react-virtual";
import {
  Bug,
  CheckSquare,
  Layers,
  ListTree,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { IssueRow, ProjectFieldRow, ProjectHeader, ProjectStatus } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import type {
  CustomFieldsTranslator,
  GroupKey,
  ListFields,
  SavedFilter,
  SortKey,
  Translator,
} from "./issue-list-helpers";
import { DELIVERY_HOURS, DELIVERY_WEEKDAYS } from "./issue-list-helpers";

type QuickFilterInput = {
  status?: string;
  priority?: string;
  type?: string;
  onlyMine?: boolean;
};

export function ListPageHeader({
  project,
  t,
  canEdit,
  importing,
  importRef,
  onImport,
  onCreate,
}: {
  project: ProjectHeader;
  t: Translator;
  canEdit: boolean;
  importing: boolean;
  importRef: React.RefObject<HTMLInputElement | null>;
  onImport: React.ChangeEventHandler<HTMLInputElement>;
  onCreate: () => void;
}) {
  return (
    <PageHeader
      actions={
        <div className="flex flex-wrap items-center gap-[var(--space-3)]">
          <Button asChild size="sm" variant="secondary">
            <a href={`/api/projects/${project.key}/issues/export`}>{t("exportCsv")}</a>
          </Button>
          {canEdit ? (
            <>
              <Button
                disabled={importing}
                onClick={() => importRef.current?.click()}
                size="sm"
                type="button"
                variant="secondary"
              >
                {importing ? t("importing") : t("importCsv")}
              </Button>
              <input
                accept=".csv,text/csv"
                className="hidden"
                onChange={onImport}
                ref={importRef}
                type="file"
              />
              <Button onClick={onCreate} size="sm" variant="primary">
                <Plus aria-hidden="true" />
                {t("createIssue")}
              </Button>
            </>
          ) : null}
        </div>
      }
      eyebrow={`${project.key} · ${project.name}`}
      title={t("list")}
    />
  );
}

export function QuickFilterControls({
  t,
  applyQuick,
  onlyMine,
  quickStatus,
  quickPriority,
  quickType,
  statuses,
}: {
  t: Translator;
  applyQuick: (next: QuickFilterInput) => void;
  onlyMine: boolean;
  quickStatus: string;
  quickPriority: string;
  quickType: string;
  statuses: ProjectStatus[];
}) {
  return (
    <>
      <ToggleGroup
        aria-label={t("quickFilters")}
        onValueChange={(value) => {
          if (value) {
            applyQuick({ onlyMine: value === "mine" });
          }
        }}
        type="single"
        value={onlyMine ? "mine" : "all"}
      >
        <ToggleGroupItem value="all">{t("allIssues")}</ToggleGroupItem>
        <ToggleGroupItem value="mine">{t("onlyMine")}</ToggleGroupItem>
      </ToggleGroup>
      <Select
        aria-label={t("filterStatus")}
        className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
        onChange={(event) => applyQuick({ status: event.target.value })}
        value={quickStatus}
      >
        <option value="">{t("anyStatus")}</option>
        {statuses.map((status) => (
          <option key={status.id} value={status.name}>
            {status.name}
          </option>
        ))}
      </Select>
      <Select
        aria-label={t("filterPriority")}
        className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
        onChange={(event) => applyQuick({ priority: event.target.value })}
        value={quickPriority}
      >
        <option value="">{t("anyPriority")}</option>
        <option value="highest">{t("priorityHighest")}</option>
        <option value="high">{t("priorityHigh")}</option>
        <option value="medium">{t("priorityMedium")}</option>
        <option value="low">{t("priorityLow")}</option>
        <option value="lowest">{t("priorityLowest")}</option>
      </Select>
      <Select
        aria-label={t("filterType")}
        className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
        onChange={(event) => applyQuick({ type: event.target.value })}
        value={quickType}
      >
        <option value="">{t("anyType")}</option>
        <option value="story">{t("typeStory")}</option>
        <option value="task">{t("typeTask")}</option>
        <option value="bug">{t("typeBug")}</option>
        <option value="epic">{t("typeEpic")}</option>
        <option value="subtask">{t("typeSubtask")}</option>
      </Select>
    </>
  );
}

export function FieldsMenu({
  t,
  customFieldsText,
  fields,
  setFields,
  activeCustomFields,
  visibleCustomFields,
  setVisibleCustomFields,
}: {
  t: Translator;
  customFieldsText: CustomFieldsTranslator;
  fields: ListFields;
  setFields: React.Dispatch<React.SetStateAction<ListFields>>;
  activeCustomFields: ProjectFieldRow[];
  visibleCustomFields: Set<string>;
  setVisibleCustomFields: React.Dispatch<React.SetStateAction<Set<string>>>;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" type="button" variant="secondary">
          <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />
          {t("fields")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("columns")}</DropdownMenuLabel>
        <DropdownMenuCheckboxItem
          checked={fields.assignee}
          onCheckedChange={(checked) => setFields((current) => ({ ...current, assignee: checked }))}
        >
          {t("assignee")}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={fields.priority}
          onCheckedChange={(checked) => setFields((current) => ({ ...current, priority: checked }))}
        >
          {t("priority")}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={fields.due}
          onCheckedChange={(checked) => setFields((current) => ({ ...current, due: checked }))}
        >
          {t("due")}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={fields.updated}
          onCheckedChange={(checked) => setFields((current) => ({ ...current, updated: checked }))}
        >
          {t("updated")}
        </DropdownMenuCheckboxItem>
        {activeCustomFields.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{customFieldsText("title")}</DropdownMenuLabel>
            {activeCustomFields.map((field) => (
              <DropdownMenuCheckboxItem
                checked={visibleCustomFields.has(field.id)}
                key={field.id}
                onCheckedChange={(checked) =>
                  setVisibleCustomFields((current) => {
                    const next = new Set(current);
                    if (checked) {
                      next.add(field.id);
                    } else {
                      next.delete(field.id);
                    }
                    return next;
                  })
                }
              >
                {field.name}
              </DropdownMenuCheckboxItem>
            ))}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AdvancedFilter({
  t,
  parseError,
  queryText,
  updateQuery,
  applyQuery,
  loading,
  onClear,
}: {
  t: Translator;
  parseError: string | null;
  queryText: string;
  updateQuery: (value: string) => void;
  applyQuery: () => void;
  loading: boolean;
  onClear: () => void;
}) {
  return (
    <details
      className="mb-[var(--space-4)] [&>summary]:mb-[var(--space-2)] [&>summary]:inline-flex [&>summary]:cursor-pointer [&>summary]:items-center [&>summary]:gap-[var(--space-2)] [&>summary]:text-fg-subtle"
      data-testid="advanced-filter"
    >
      <summary>{t("advancedQuery")}</summary>
      <div className="mb-[var(--space-4)] flex items-center gap-[var(--space-3)] rounded-lg border border-line-subtle bg-surface p-[var(--space-3)] shadow-[var(--shadow-sm)]">
        <label className="relative flex flex-1 items-center" htmlFor="issue-filter">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-[var(--space-4)] text-fg-subtle size-4 shrink-0"
          />
          <Input
            aria-invalid={Boolean(parseError)}
            className="pl-[var(--space-8)]"
            id="issue-filter"
            list="issue-filter-suggestions"
            onChange={(event) => updateQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                applyQuery();
              }
            }}
            placeholder={t("filterPlaceholder")}
            value={queryText}
          />
        </label>
        <Button
          disabled={loading || Boolean(parseError)}
          onClick={applyQuery}
          size="sm"
          type="button"
          variant="secondary"
        >
          {t("apply")}
        </Button>
        <Button onClick={onClear} size="sm" type="button" variant="ghost">
          {t("clear")}
        </Button>
      </div>
    </details>
  );
}

export function QueryMessages({
  parseError,
  terms,
  onRemove,
}: {
  parseError: string | null;
  terms: IssueQuery["terms"];
  onRemove: (index: number) => void;
}) {
  return (
    <>
      {parseError ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {parseError}
        </p>
      ) : null}

      {terms.length > 0 && !parseError ? (
        <div className="chips">
          {terms.map((term, index) => (
            <button
              className="inline-flex cursor-pointer items-center gap-[var(--space-2)] rounded-full border border-line bg-surface px-[var(--space-3)] py-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted hover:border-line-strong hover:text-fg"
              key={`${term.kind}-${serializeQuery({ terms: [term] })}`}
              onClick={() => onRemove(index)}
              type="button"
            >
              {serializeQuery({ terms: [term] })}
              <X className="size-4 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

export function SavedFilterSchedule({
  filter,
  currentUserId,
  t,
  subscriptions,
  scheduleHours,
  scheduleWeekdays,
  setSubscriptions,
  setScheduleHours,
  setScheduleWeekdays,
}: {
  filter: SavedFilter;
  currentUserId: string;
  t: Translator;
  subscriptions: Record<string, string>;
  scheduleHours: Record<string, number>;
  scheduleWeekdays: Record<string, number>;
  setSubscriptions: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setScheduleHours: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  setScheduleWeekdays: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}) {
  return (
    <>
      {filter.ownerId === currentUserId || filter.shared ? (
        <Select
          aria-label={t("savedFilters")}
          className="h-[var(--control-sm)] text-[length:var(--text-xs)] w-auto"
          onChange={async (event) => {
            const cadence = event.target.value as "off" | "daily" | "weekly";
            await trpc.filters.subscribe.mutate({
              filterId: filter.id,
              cadence,
              deliveryHour: scheduleHours[filter.id] ?? 9,
              deliveryWeekday: scheduleWeekdays[filter.id] ?? 1,
            });
            setSubscriptions((current) => {
              const next = { ...current };
              if (cadence === "off") {
                delete next[filter.id];
              } else {
                next[filter.id] = cadence;
              }
              return next;
            });
          }}
          value={subscriptions[filter.id] ?? "off"}
        >
          <option value="off">{t("subscribeOff")}</option>
          <option value="daily">{t("subscribeDaily")}</option>
          <option value="weekly">{t("subscribeWeekly")}</option>
        </Select>
      ) : null}
      {filter.ownerId === currentUserId || filter.shared ? (
        <Select
          aria-label={t("deliveryHour")}
          className="h-[var(--control-sm)] text-[length:var(--text-xs)] w-auto"
          disabled={!subscriptions[filter.id] || subscriptions[filter.id] === "off"}
          onChange={async (event) => {
            const hour = Number(event.target.value);
            setScheduleHours((current) => ({ ...current, [filter.id]: hour }));
            await trpc.filters.subscribe.mutate({
              filterId: filter.id,
              cadence: subscriptions[filter.id] as "daily" | "weekly",
              deliveryHour: hour,
              deliveryWeekday: scheduleWeekdays[filter.id] ?? 1,
            });
          }}
          value={scheduleHours[filter.id] ?? 9}
        >
          {DELIVERY_HOURS.map((hour) => (
            <option key={hour} value={hour}>
              {t("hourUtc", { hour })}
            </option>
          ))}
        </Select>
      ) : null}
      {(filter.ownerId === currentUserId || filter.shared) &&
      subscriptions[filter.id] === "weekly" ? (
        <Select
          aria-label={t("deliveryWeekday")}
          className="h-[var(--control-sm)] text-[length:var(--text-xs)] w-auto"
          onChange={async (event) => {
            const day = Number(event.target.value);
            setScheduleWeekdays((current) => ({ ...current, [filter.id]: day }));
            await trpc.filters.subscribe.mutate({
              filterId: filter.id,
              cadence: "weekly",
              deliveryHour: scheduleHours[filter.id] ?? 9,
              deliveryWeekday: day,
            });
          }}
          value={scheduleWeekdays[filter.id] ?? 1}
        >
          {DELIVERY_WEEKDAYS.map((day) => (
            <option key={day} value={day}>
              {t("dayUtc", { day })}
            </option>
          ))}
        </Select>
      ) : null}
    </>
  );
}

export function SavedFilterChip({
  filter,
  currentUserId,
  t,
  projectId,
  setSavedFilters,
  onApply,
  removeSavedFilter,
  schedule,
}: {
  filter: SavedFilter;
  currentUserId: string;
  t: Translator;
  projectId: string;
  setSavedFilters: React.Dispatch<React.SetStateAction<SavedFilter[]>>;
  onApply: (query: string) => void;
  removeSavedFilter: (id: string) => void;
  schedule: React.ReactNode;
}) {
  return (
    <span className="inline-flex cursor-pointer items-center gap-[var(--space-2)] rounded-full border border-line bg-surface px-[var(--space-3)] py-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted hover:border-line-strong hover:text-fg">
      <button
        className="cursor-pointer border-0 bg-transparent p-0 text-inherit"
        onClick={() => onApply(filter.query)}
        type="button"
      >
        {filter.name}
      </button>
      {schedule}
      {filter.ownerId === currentUserId ? (
        <button
          className="cursor-pointer border-0 bg-transparent p-0 text-inherit"
          onClick={async () => {
            await trpc.filters.update.mutate({
              id: filter.id,
              shared: !filter.shared,
            });
            setSavedFilters(await trpc.filters.list.query({ projectId }));
          }}
          type="button"
        >
          {filter.shared ? t("unshare") : t("share")}
        </button>
      ) : null}
      {filter.ownerId === currentUserId ? (
        <IconButton
          label={t("remove")}
          onClick={() => void removeSavedFilter(filter.id)}
          size="icon-sm"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </IconButton>
      ) : null}
    </span>
  );
}

export function ListEmptyState({
  t,
  appliedQuery,
  canEdit,
  onClear,
  onCreate,
}: {
  t: Translator;
  appliedQuery: string;
  canEdit: boolean;
  onClear: () => void;
  onCreate: () => void;
}) {
  return (
    <EmptyState
      action={
        appliedQuery ? (
          <Button onClick={onClear} variant="secondary">
            {t("clear")}
          </Button>
        ) : canEdit ? (
          <Button onClick={onCreate} variant="primary">
            <Plus aria-hidden="true" />
            {t("createIssue")}
          </Button>
        ) : undefined
      }
      description={appliedQuery ? t("filterPlaceholder") : t("noIssuesCopy")}
      icon={<ListTree aria-hidden="true" className="size-4 shrink-0" />}
      title={appliedQuery ? t("noMatches") : t("noIssues")}
    />
  );
}

export function GroupByToolbar({
  t,
  groupBy,
  onGroupByChange,
  count,
}: {
  t: Translator;
  groupBy: GroupKey;
  onGroupByChange: (group: GroupKey) => void;
  count: number;
}) {
  return (
    <div className="flex items-center justify-between gap-[var(--space-3)] mb-[var(--space-3)]">
      <label className="flex flex-wrap items-center gap-[var(--space-3)]" htmlFor="group-by">
        <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
          {t("groupBy")}
        </span>
        <Select
          className="w-[160px] h-[var(--control-sm)] text-[length:var(--text-xs)]"
          id="group-by"
          onChange={(event) => onGroupByChange(event.target.value as GroupKey)}
          value={groupBy}
        >
          <option value="none">{t("groupNone")}</option>
          <option value="status">{t("groupStatus")}</option>
          <option value="assignee">{t("groupAssignee")}</option>
          <option value="priority">{t("groupPriority")}</option>
          <option value="sprint">{t("groupSprint")}</option>
        </Select>
      </label>
      <span className="text-fg-subtle">{t("issueCount", { count })}</span>
    </div>
  );
}

export function IssueTableHead({
  t,
  canEdit,
  items,
  selectedIds,
  setSelectedIds,
  fields,
  sortHeader,
  visibleCustomFieldDefs,
}: {
  t: Translator;
  canEdit: boolean;
  items: IssueRow[];
  selectedIds: Set<string>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  fields: ListFields;
  sortHeader: (key: SortKey, label: string) => React.ReactNode;
  visibleCustomFieldDefs: ProjectFieldRow[];
}) {
  return (
    <div
      className="flex min-h-[var(--control-md)] min-w-[860px] items-center gap-[var(--space-3)] border-b border-line-subtle bg-subtle px-[var(--space-5)] text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.04em] text-fg-subtle"
      data-testid="issue-table-head"
    >
      <span className="flex w-6 shrink-0 items-center justify-center">
        {canEdit ? (
          <Checkbox
            aria-label={t("selectAll")}
            checked={items.length > 0 && items.every((issue) => selectedIds.has(issue.id))}
            onChange={(event) => {
              setSelectedIds(
                event.target.checked ? new Set(items.map((issue) => issue.id)) : new Set(),
              );
            }}
          />
        ) : null}
      </span>
      <span className="w-[76px] shrink-0">{sortHeader("key", t("key"))}</span>
      <span className="w-20 shrink-0">{t("type")}</span>
      <span className="min-w-[160px] flex-1">{sortHeader("title", t("summary"))}</span>
      <span className="w-[120px] shrink-0">{sortHeader("status", t("status"))}</span>
      {fields.assignee ? <span className="w-[120px] shrink-0">{t("assignee")}</span> : null}
      {fields.priority ? (
        <span className="w-[76px] shrink-0">{sortHeader("priority", t("priority"))}</span>
      ) : null}
      {fields.due ? <span className="w-[84px] shrink-0">{sortHeader("due", t("due"))}</span> : null}
      {fields.updated ? (
        <span className="w-[76px] shrink-0">{sortHeader("updated", t("updated"))}</span>
      ) : null}
      {visibleCustomFieldDefs.map((field) => (
        <span
          className="w-[120px] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap"
          key={field.id}
        >
          {field.name}
        </span>
      ))}
    </div>
  );
}

export function IssueRows({
  groupBy,
  groups,
  items,
  measure,
  renderRow,
  scrollMargin,
  totalSize,
  virtualRows,
}: {
  groupBy: GroupKey;
  groups: Array<{ key: string; label: string; items: IssueRow[] }>;
  items: IssueRow[];
  measure: (node: HTMLElement | null) => void;
  renderRow: (
    issue: IssueRow,
    style?: React.CSSProperties,
    virtual?: { index: number; measure: (node: HTMLElement | null) => void },
  ) => React.ReactNode;
  scrollMargin: number;
  totalSize: number;
  virtualRows: VirtualItem[];
}) {
  return groupBy === "none" ? (
    <div className="relative" style={{ height: `${totalSize}px` }}>
      {virtualRows.map((virtualRow) => {
        const issue = items[virtualRow.index];
        if (!issue) {
          return null;
        }

        return renderRow(
          issue,
          {
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            transform: `translateY(${virtualRow.start - scrollMargin}px)`,
          },
          {
            index: virtualRow.index,
            measure,
          },
        );
      })}
    </div>
  ) : (
    <div>
      {groups.map((group) => (
        <section key={group.key}>
          <div
            className="flex items-center gap-[var(--space-2)] border-t border-line-subtle bg-subtle px-[var(--space-5)] py-[var(--space-2)] text-[length:var(--text-xs)] text-fg-muted"
            data-testid="issue-group-head"
          >
            <strong>{group.label}</strong>
            <Badge>{group.items.length}</Badge>
          </div>
          {group.items.map((issue) => renderRow(issue))}
        </section>
      ))}
    </div>
  );
}

export function QuickCreateBar({
  t,
  hasRequiredFields,
  onOpenCreate,
  quickPending,
  quickTitle,
  onQuickTitleChange,
  onQuickCreate,
}: {
  t: Translator;
  hasRequiredFields: boolean;
  onOpenCreate: () => void;
  quickPending: boolean;
  quickTitle: string;
  onQuickTitleChange: (title: string) => void;
  onQuickCreate: () => void;
}) {
  return hasRequiredFields ? (
    <div className="quick-create">
      <Button onClick={onOpenCreate} variant="secondary">
        <Plus aria-hidden="true" />
        {t("createIssue")}
      </Button>
    </div>
  ) : (
    <div className="quick-create">
      <Plus className="size-4 shrink-0" aria-hidden="true" />
      <Input
        aria-label={t("quickCreatePlaceholder")}
        disabled={quickPending}
        onChange={(event) => onQuickTitleChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) {
            return;
          }

          if (event.key === "Enter") {
            event.preventDefault();
            onQuickCreate();
          }
        }}
        placeholder={t("quickCreatePlaceholder")}
        value={quickTitle}
      />
    </div>
  );
}

export function LoadMoreBar({
  t,
  loading,
  onLoadMore,
}: {
  t: Translator;
  loading: boolean;
  onLoadMore: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-[var(--space-3)] justify-center mt-[var(--space-5)]">
      <Button disabled={loading} onClick={onLoadMore} type="button" variant="secondary">
        {t("loadMore")}
      </Button>
    </div>
  );
}

export function TypeIcon({ type }: { type: IssueRow["type"] }) {
  if (type === "bug") {
    return <Bug className="size-4 shrink-0" aria-hidden="true" />;
  }
  if (type === "epic") {
    return <Layers className="size-4 shrink-0" aria-hidden="true" />;
  }
  if (type === "subtask") {
    return <ListTree className="size-4 shrink-0" aria-hidden="true" />;
  }
  return <CheckSquare className="size-4 shrink-0" aria-hidden="true" />;
}
