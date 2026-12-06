"use client";

import { buttonVariants, Field, FieldLabel, Input, Select, Textarea } from "@app/ui";
import { Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CustomFieldInput } from "@/components/custom-field-input";
import type {
  ProjectFieldRow,
  ProjectIssueTypeRow,
  ProjectMember,
  ProjectSprint,
  ProjectStatus,
} from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import "./modal.css";

type IssueType = "epic" | "story" | "task" | "bug" | "subtask";
type IssuePriority = "lowest" | "low" | "medium" | "high" | "highest";

export function NewIssueDialog({
  open,
  projectId,
  statuses,
  members,
  sprints = [],
  initialStatusId,
  initialSprintId,
  onClose,
  onCreated,
}: {
  open: boolean;
  projectId: string;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  sprints?: ProjectSprint[];
  initialStatusId?: string | null;
  initialSprintId?: string | null;
  onClose: () => void;
  onCreated: (issueId: string, open: boolean, keepOpen: boolean) => void;
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const titleRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<IssueType>("task");
  const [issueTypeId, setIssueTypeId] = useState("");
  const [issueTypes, setIssueTypes] = useState<ProjectIssueTypeRow[] | null>(null);
  const [fields, setFields] = useState<ProjectFieldRow[] | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, unknown>>({});
  const [title, setTitle] = useState("");
  const [statusId, setStatusId] = useState(
    initialStatusId ?? statuses.find((status) => status.isInitial)?.id ?? statuses[0]?.id ?? "",
  );
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<IssuePriority>("medium");
  const [description, setDescription] = useState("");
  const [estimate, setEstimate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [sprintId, setSprintId] = useState(initialSprintId ?? "");
  const [createAnother, setCreateAnother] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setType("task");
    setTitle("");
    setStatusId(
      initialStatusId ?? statuses.find((status) => status.isInitial)?.id ?? statuses[0]?.id ?? "",
    );
    setAssigneeId("");
    setPriority("medium");
    setDescription("");
    setEstimate("");
    setDueDate("");
    setSprintId(initialSprintId ?? "");
    setShowMore(false);
    setFieldValues({});
    setError(null);
    titleRef.current?.focus();
  }, [open, statuses, initialStatusId, initialSprintId]);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;
    setIssueTypes(null);
    setFields(null);

    void Promise.all([
      trpc.projects.issueTypes.query({ projectId }),
      trpc.projects.fields.query({ projectId }),
    ])
      .then(([typeRows, fieldRows]) => {
        if (cancelled) {
          return;
        }
        const activeTypes = typeRows.filter((item) => !item.archivedAt);
        const activeFields = fieldRows.filter((item) => !item.archivedAt);
        setIssueTypes(activeTypes);
        setFields(activeFields);
        const defaultType = activeTypes.find((item) => item.isDefault) ?? activeTypes[0];
        if (defaultType) {
          setIssueTypeId(defaultType.id);
          setType(defaultType.baseType);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIssueTypes([]);
          setFields([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, projectId]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const requiredFields = (fields ?? []).filter((field) => field.required);
  const optionalFields = (fields ?? []).filter((field) => !field.required);

  function renderCustomField(field: ProjectFieldRow) {
    return (
      <Field className="min-w-[14rem] flex-1" key={field.id}>
        <FieldLabel htmlFor={`new-cf-${field.id}`}>
          {field.name}
          {field.required ? " *" : ""}
        </FieldLabel>
        <CustomFieldInput
          field={field}
          idPrefix="new-cf"
          members={members}
          mode="create"
          onChange={(value) => setFieldValues((current) => ({ ...current, [field.id]: value }))}
          value={fieldValues[field.id]}
        />
      </Field>
    );
  }

  async function create(openAfter: boolean) {
    if (!title.trim() || pending) {
      return;
    }

    const isEmptyValue = (value: unknown) =>
      value === null ||
      value === undefined ||
      value === "" ||
      (Array.isArray(value) && value.length === 0);
    const missing = (fields ?? []).find(
      (field) => field.required && isEmptyValue(fieldValues[field.id]),
    );
    if (missing) {
      setError(t("requiredField", { name: missing.name }));
      return;
    }

    setPending(true);
    setError(null);

    try {
      const bodyText = description.trim();
      const selectedType = issueTypes?.find((item) => item.id === issueTypeId);
      const customValues = (fields ?? [])
        .filter((field) => fieldValues[field.id] !== undefined)
        .map((field) => ({ fieldId: field.id, value: fieldValues[field.id] }));
      const created = await trpc.issues.create.mutate({
        projectId,
        type: selectedType?.baseType ?? type,
        issueTypeId: issueTypeId || undefined,
        fieldValues: customValues.length > 0 ? customValues : undefined,
        title,
        body: bodyText
          ? {
              type: "doc",
              content: [{ type: "paragraph", content: [{ type: "text", text: bodyText }] }],
            }
          : null,
        bodyText,
        statusId: statusId || undefined,
        assigneeId: assigneeId || null,
        priority,
        estimate: estimate.trim() || null,
        dueDate: dueDate || null,
        sprintId: sprintId || null,
      });
      const keepOpen = createAnother || openAfter;
      setFieldValues({});
      onCreated(created.id, openAfter && !createAnother, keepOpen);
      if (!keepOpen) {
        onClose();
      }
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the issue");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div aria-modal="true" className="modal modal--wide" role="dialog">
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ justifyContent: "space-between" }}
        >
          <div>
            <h2
              className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]"
              style={{ margin: 0 }}
            >
              {t("createTitle")}
            </h2>
            <p className="sub">{t("createCopy")}</p>
          </div>
          <button
            aria-label={common("cancel")}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
            onClick={onClose}
            type="button"
          >
            <X className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div
          className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1"
          style={{ marginTop: "var(--space-5)" }}
        >
          <label
            className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
            htmlFor="new-issue-type"
            style={{ gridColumn: "span 3" }}
          >
            <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              {t("type")}
            </span>
            <Select
              id="new-issue-type"
              onChange={(event) => {
                if (issueTypes && issueTypes.length > 0) {
                  const selected = issueTypes.find((item) => item.id === event.target.value);
                  if (selected) {
                    setIssueTypeId(selected.id);
                    setType(selected.baseType);
                  }
                  return;
                }
                setType(event.target.value as IssueType);
              }}
              value={issueTypes && issueTypes.length > 0 ? issueTypeId : type}
            >
              {issueTypes && issueTypes.length > 0 ? (
                issueTypes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))
              ) : (
                <>
                  <option value="task">{t("typeTask")}</option>
                  <option value="story">{t("typeStory")}</option>
                  <option value="bug">{t("typeBug")}</option>
                  <option value="epic">{t("typeEpic")}</option>
                  <option value="subtask">{t("typeSubtask")}</option>
                </>
              )}
            </Select>
          </label>

          <label
            className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
            htmlFor="new-issue-title"
            style={{ gridColumn: "span 9" }}
          >
            <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              {t("issueTitle")}
            </span>
            <Input
              id="new-issue-title"
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) {
                  return;
                }

                if (event.key === "Enter") {
                  event.preventDefault();
                  void create(event.metaKey || event.ctrlKey);
                }
              }}
              placeholder={t("issueTitlePlaceholder")}
              ref={titleRef}
              value={title}
            />
          </label>

          <label
            className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
            htmlFor="new-issue-status"
            style={{ gridColumn: "span 4" }}
          >
            <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              {t("status")}
            </span>
            <Select
              id="new-issue-status"
              onChange={(event) => setStatusId(event.target.value)}
              value={statusId}
            >
              {statuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.name}
                </option>
              ))}
            </Select>
          </label>

          <label
            className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
            htmlFor="new-issue-assignee"
            style={{ gridColumn: "span 4" }}
          >
            <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              {t("assignee")}
            </span>
            <Select
              id="new-issue-assignee"
              onChange={(event) => setAssigneeId(event.target.value)}
              value={assigneeId}
            >
              <option value="">{t("unassigned")}</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </Select>
          </label>

          <label
            className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
            htmlFor="new-issue-priority"
            style={{ gridColumn: "span 4" }}
          >
            <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              {t("priority")}
            </span>
            <Select
              id="new-issue-priority"
              onChange={(event) => setPriority(event.target.value as IssuePriority)}
              value={priority}
            >
              <option value="lowest">{t("priorityLowest")}</option>
              <option value="low">{t("priorityLow")}</option>
              <option value="medium">{t("priorityMedium")}</option>
              <option value="high">{t("priorityHigh")}</option>
              <option value="highest">{t("priorityHighest")}</option>
            </Select>
          </label>
        </div>

        {requiredFields.length > 0 ? (
          <div
            className="flex flex-wrap gap-[var(--space-4)]"
            style={{ marginTop: "var(--space-4)" }}
          >
            {requiredFields.map(renderCustomField)}
          </div>
        ) : null}

        <label
          className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
          htmlFor="new-issue-description"
          style={{ marginTop: "var(--space-5)" }}
        >
          <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
            {t("description")}
          </span>
          <Textarea
            id="new-issue-description"
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t("descriptionPlaceholder")}
            rows={3}
            value={description}
          />
        </label>

        <button
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          onClick={() => setShowMore((current) => !current)}
          type="button"
        >
          {showMore ? t("hideAdvancedQuery") : t("more")}
        </button>

        {showMore ? (
          <div
            className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1"
            style={{ marginTop: "var(--space-3)" }}
          >
            <label
              className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
              htmlFor="new-issue-estimate"
              style={{ gridColumn: "span 4" }}
            >
              <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                {t("estimate")}
              </span>
              <Input
                id="new-issue-estimate"
                inputMode="decimal"
                onChange={(event) => setEstimate(event.target.value)}
                value={estimate}
              />
            </label>
            <label
              className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
              htmlFor="new-issue-due"
              style={{ gridColumn: "span 4" }}
            >
              <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                {t("dueDate")}
              </span>
              <Input
                id="new-issue-due"
                onChange={(event) => setDueDate(event.target.value)}
                type="date"
                value={dueDate}
              />
            </label>
            <label
              className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
              htmlFor="new-issue-sprint"
              style={{ gridColumn: "span 4" }}
            >
              <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                {t("sprint")}
              </span>
              <Select
                id="new-issue-sprint"
                onChange={(event) => setSprintId(event.target.value)}
                value={sprintId}
              >
                <option value="">{t("none")}</option>
                {sprints
                  .filter((sprint) => sprint.state !== "closed")
                  .map((sprint) => (
                    <option key={sprint.id} value={sprint.id}>
                      {sprint.name}
                    </option>
                  ))}
              </Select>
            </label>
            {optionalFields.length > 0 ? (
              <div
                className="flex flex-wrap gap-[var(--space-4)]"
                style={{ gridColumn: "span 12" }}
              >
                {optionalFields.map(renderCustomField)}
              </div>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <p
            className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ justifyContent: "space-between", marginTop: "var(--space-5)" }}
        >
          <label
            className="flex flex-wrap items-center gap-[var(--space-3)]"
            style={{ gap: "var(--space-2)", fontSize: "var(--text-sm)" }}
          >
            <input
              checked={createAnother}
              onChange={(event) => setCreateAnother(event.target.checked)}
              type="checkbox"
            />
            {t("createAnother")}
          </label>
          <div className="flex flex-wrap items-center gap-[var(--space-3)]">
            <button className={buttonVariants()} onClick={onClose} type="button">
              {common("cancel")}
            </button>
            <button
              className={buttonVariants({ variant: "primary" })}
              disabled={pending || !title.trim()}
              onClick={() => void create(false)}
              type="button"
            >
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              {pending ? t("creating") : t("create")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
