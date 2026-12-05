"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Select,
  Toast,
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Priority = "lowest" | "low" | "medium" | "high" | "highest";
type Trigger = "issue_created" | "issue_status_changed" | "comment_added";
type Option = { id: string; name: string };
type FieldOption = Option & { type: string };
type ConditionType =
  | "issue_type"
  | "priority"
  | "label"
  | "component"
  | "sprint"
  | "status"
  | "field";
type ConditionItem = { id: string; type: ConditionType; value: string; fieldValue?: string };
type Rule = {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  conditions: { mode: "all" | "any"; items: Array<Record<string, unknown>> };
  assignUserId: string | null;
  assignToReporter: boolean;
  setPriority: Priority | null;
  setStatusId: string | null;
  notifyUserId: string | null;
};
type Run = {
  id: string;
  ruleName: string | null;
  issue: { key: string } | null;
  trigger: string;
  status: string;
  reason: string | null;
  createdAt: string;
};
type Preview = {
  trigger: Trigger;
  rules: Array<{
    ruleId: string;
    ruleName: string;
    matched: boolean;
    assignment: string | null;
    priority: Priority | null;
    statusId: string | null;
    notifyUserId: string | null;
    reason: string | null;
  }>;
};

const priorities: Priority[] = ["lowest", "low", "medium", "high", "highest"];
const triggers: Trigger[] = ["issue_created", "issue_status_changed", "comment_added"];

const emptyForm = {
  name: "",
  trigger: "issue_created" as Trigger,
  mode: "all" as "all" | "any",
  items: [] as ConditionItem[],
  assignToReporter: false,
  assignUserId: "",
  setPriority: "" as Priority | "",
  setStatusId: "",
  notifyUserId: "",
};

function priorityLabel(t: (key: string) => string, priority: Priority): string {
  return t(`priority${priority.charAt(0).toUpperCase()}${priority.slice(1)}`);
}

export function AutomationSettings({
  projectId,
  initialRules,
  initialRuns,
  issueTypes,
  statuses,
  members,
  issues,
  options,
}: {
  projectId: string;
  initialRules: Rule[];
  initialRuns: Run[];
  issueTypes: Option[];
  statuses: Array<Option & { category: string }>;
  members: Option[];
  issues: Array<{ id: string; key: string; title: string }>;
  options: {
    labels: Option[];
    components: Option[];
    sprints: Option[];
    fields: FieldOption[];
  };
}) {
  const t = useTranslations("automation");
  const issueT = useTranslations("issues");
  const [rules, setRules] = useState(initialRules);
  const [runs, setRuns] = useState(initialRuns);
  const [form, setForm] = useState(emptyForm);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);
  const [previewIssueId, setPreviewIssueId] = useState(issues[0]?.id ?? "");
  const [previewTrigger, setPreviewTrigger] = useState<Trigger>("issue_created");
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    const [nextRules, nextRuns] = await Promise.all([
      trpc.automation.list.query({ projectId }),
      trpc.automation.runs.query({ projectId }),
    ]);
    setRules(nextRules as Rule[]);
    const issueById = new Map(issues.map((issue) => [issue.id, issue.key]));
    setRuns(
      nextRuns.map((run) => ({
        ...run,
        createdAt: new Date(run.createdAt).toISOString(),
        issue: run.issueId ? { key: issueById.get(run.issueId) ?? run.issueId } : null,
      })),
    );
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      await trpc.automation.create.mutate({
        projectId,
        name: form.name.trim(),
        trigger: form.trigger,
        conditions: {
          mode: form.mode,
          items: form.items.map((item) => {
            switch (item.type) {
              case "issue_type":
                return { type: "issue_type" as const, issueTypeId: item.value };
              case "priority":
                return { type: "priority" as const, priority: item.value as Priority };
              case "label":
                return { type: "label" as const, labelId: item.value };
              case "component":
                return { type: "component" as const, componentId: item.value };
              case "sprint":
                return { type: "sprint" as const, sprintId: item.value };
              case "status":
                return { type: "status" as const, statusId: item.value };
              case "field":
                return {
                  type: "field" as const,
                  fieldId: item.value,
                  value: item.fieldValue ?? "",
                };
              default:
                return { type: "issue_type" as const, issueTypeId: item.value };
            }
          }),
        },
        assignToReporter: form.assignToReporter,
        assignUserId: form.assignToReporter ? null : form.assignUserId || null,
        setPriority: (form.setPriority || null) as Priority | null,
        setStatusId: form.setStatusId || null,
        notifyUserId: form.notifyUserId || null,
      });
      setForm(emptyForm);
      await reload();
      setNotice({ tone: "neutral", text: t("created") });
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  async function toggle(rule: Rule) {
    setPending(true);
    try {
      await trpc.automation.update.mutate({
        projectId,
        ruleId: rule.id,
        enabled: !rule.enabled,
      });
      await reload();
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  async function remove(rule: Rule) {
    setPending(true);
    try {
      await trpc.automation.delete.mutate({ projectId, ruleId: rule.id });
      await reload();
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  async function runPreview() {
    if (!previewIssueId) return;
    setPending(true);
    try {
      setPreview(
        await trpc.automation.preview.query({
          projectId,
          issueId: previewIssueId,
          trigger: previewTrigger,
        }),
      );
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  function optionList(type: ConditionType): Option[] {
    switch (type) {
      case "issue_type":
        return issueTypes;
      case "label":
        return options.labels;
      case "component":
        return options.components;
      case "sprint":
        return options.sprints;
      case "status":
        return statuses;
      case "field":
        return options.fields;
      default:
        return [];
    }
  }

  function conditionLabel(condition: Record<string, unknown>): string {
    if (condition.type === "priority") {
      return t("conditionPriorityIs", {
        value: priorityLabel(issueT, condition.priority as Priority),
      });
    }
    if (condition.type === "field") {
      const field = options.fields.find((entry) => entry.id === condition.fieldId);
      return t("conditionFieldIs", {
        field: field?.name ?? String(condition.fieldId),
        value: String(condition.value),
      });
    }
    const type = condition.type as ConditionType;
    const id =
      type === "issue_type"
        ? condition.issueTypeId
        : type === "label"
          ? condition.labelId
          : type === "component"
            ? condition.componentId
            : type === "sprint"
              ? condition.sprintId
              : condition.statusId;
    const name = optionList(type).find((entry) => entry.id === id)?.name ?? String(id);
    const label =
      type === "issue_type"
        ? t("conditionTypeIs")
        : type === "label"
          ? t("conditionLabelIs")
          : type === "component"
            ? t("conditionComponentIs")
            : type === "sprint"
              ? t("conditionSprintIs")
              : t("conditionStatusIs");
    return `${label} ${name}`;
  }

  function actionText(rule: Rule): string {
    const parts: string[] = [];
    if (rule.assignToReporter) parts.push(t("actionReporter"));
    if (rule.assignUserId) {
      const member = members.find((entry) => entry.id === rule.assignUserId);
      parts.push(t("actionAssign", { name: member?.name ?? rule.assignUserId }));
    }
    if (rule.setPriority) {
      parts.push(t("actionPriority", { priority: priorityLabel(issueT, rule.setPriority) }));
    }
    if (rule.setStatusId) {
      const status = statuses.find((entry) => entry.id === rule.setStatusId);
      parts.push(t("actionStatus", { status: status?.name ?? rule.setStatusId }));
    }
    if (rule.notifyUserId) {
      const member = members.find((entry) => entry.id === rule.notifyUserId);
      parts.push(t("actionNotify", { name: member?.name ?? rule.notifyUserId }));
    }
    return parts.join(" · ");
  }

  function triggerLabel(trigger: string): string {
    return t(`trigger_${trigger}`);
  }

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {notice ? (
        <Toast role={notice.tone === "danger" ? "alert" : "status"} tone={notice.tone}>
          {notice.text}
        </Toast>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("createTitle")}</CardTitle>
            <p className="mt-[var(--space-2)] text-[length:var(--text-sm)] text-fg-muted">
              {t("createCopy")}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-[var(--space-4)]" onSubmit={create}>
            <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="automation-name">{t("name")}</FieldLabel>
                <Input
                  id="automation-name"
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder={t("namePlaceholder")}
                  required
                  value={form.name}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="automation-trigger">{t("trigger")}</FieldLabel>
                <Select
                  id="automation-trigger"
                  onChange={(event) => setForm({ ...form, trigger: event.target.value as Trigger })}
                  value={form.trigger}
                >
                  {triggers.map((trigger) => (
                    <option key={trigger} value={trigger}>
                      {triggerLabel(trigger)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <fieldset className="m-0 flex flex-col gap-[var(--space-3)] border-0 p-0">
              <div className="flex flex-wrap items-center justify-between gap-[var(--space-2)]">
                <legend className="text-[length:var(--text-sm)] font-[number:var(--weight-semibold)]">
                  {t("conditions")}
                </legend>
                <div className="flex items-center gap-[var(--space-2)]">
                  <FieldLabel htmlFor="automation-mode">{t("match")}</FieldLabel>
                  <Select
                    id="automation-mode"
                    onChange={(event) =>
                      setForm({ ...form, mode: event.target.value as "all" | "any" })
                    }
                    value={form.mode}
                  >
                    <option value="all">{t("matchAll")}</option>
                    <option value="any">{t("matchAny")}</option>
                  </Select>
                </div>
              </div>

              {form.items.length === 0 ? (
                <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">
                  {t("noConditions")}
                </p>
              ) : (
                form.items.map((item, index) => (
                  <div
                    className="grid gap-[var(--space-2)] md:grid-cols-[10rem_1fr_auto]"
                    key={item.id}
                  >
                    <Select
                      aria-label={t("conditionTypeLabel")}
                      onChange={(event) => {
                        const type = event.target.value as ConditionType;
                        const first = optionList(type)[0]?.id ?? "";
                        setForm({
                          ...form,
                          items: form.items.map((entry, entryIndex) =>
                            entryIndex === index
                              ? { ...entry, type, value: first, fieldValue: "" }
                              : entry,
                          ),
                        });
                      }}
                      value={item.type}
                    >
                      <option value="issue_type">{t("conditionIssueType")}</option>
                      <option value="priority">{t("conditionPriority")}</option>
                      <option value="label">{t("conditionLabel")}</option>
                      <option value="component">{t("conditionComponent")}</option>
                      <option value="sprint">{t("conditionSprint")}</option>
                      <option value="status">{t("conditionStatus")}</option>
                      <option value="field">{t("conditionField")}</option>
                    </Select>

                    {item.type === "priority" ? (
                      <Select
                        aria-label={t("conditionValue")}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            items: form.items.map((entry, entryIndex) =>
                              entryIndex === index
                                ? { ...entry, value: event.target.value }
                                : entry,
                            ),
                          })
                        }
                        value={item.value}
                      >
                        {priorities.map((priority) => (
                          <option key={priority} value={priority}>
                            {priorityLabel(issueT, priority)}
                          </option>
                        ))}
                      </Select>
                    ) : item.type === "field" ? (
                      <div className="grid gap-[var(--space-2)] sm:grid-cols-2">
                        <Select
                          aria-label={t("conditionField")}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              items: form.items.map((entry, entryIndex) =>
                                entryIndex === index
                                  ? { ...entry, value: event.target.value }
                                  : entry,
                              ),
                            })
                          }
                          value={item.value}
                        >
                          {optionList("field").map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.name}
                            </option>
                          ))}
                        </Select>
                        <Input
                          aria-label={t("conditionValue")}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              items: form.items.map((entry, entryIndex) =>
                                entryIndex === index
                                  ? { ...entry, fieldValue: event.target.value }
                                  : entry,
                              ),
                            })
                          }
                          placeholder={t("conditionValue")}
                          value={item.fieldValue ?? ""}
                        />
                      </div>
                    ) : (
                      <Select
                        aria-label={t("conditionValue")}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            items: form.items.map((entry, entryIndex) =>
                              entryIndex === index
                                ? { ...entry, value: event.target.value }
                                : entry,
                            ),
                          })
                        }
                        value={item.value}
                      >
                        {optionList(item.type).map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.name}
                          </option>
                        ))}
                      </Select>
                    )}

                    <Button
                      onClick={() =>
                        setForm({
                          ...form,
                          items: form.items.filter((_, entryIndex) => entryIndex !== index),
                        })
                      }
                      size="sm"
                      type="button"
                      variant="danger-ghost"
                    >
                      {t("removeCondition")}
                    </Button>
                  </div>
                ))
              )}

              <div>
                <Button
                  onClick={() => {
                    const type: ConditionType = "issue_type";
                    setForm({
                      ...form,
                      items: [
                        ...form.items,
                        {
                          id: crypto.randomUUID(),
                          type,
                          value: optionList(type)[0]?.id ?? "",
                        },
                      ],
                    });
                  }}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t("addCondition")}
                </Button>
              </div>
            </fieldset>

            <fieldset className="m-0 flex flex-col gap-[var(--space-3)] border-0 p-0">
              <legend className="mb-[var(--space-2)] text-[length:var(--text-sm)] font-[number:var(--weight-semibold)]">
                {t("actions")}
              </legend>
              <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2">
                <div className="flex flex-col gap-[var(--space-2)]">
                  <label
                    className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
                    htmlFor="automation-assign-reporter"
                  >
                    <Checkbox
                      checked={form.assignToReporter}
                      id="automation-assign-reporter"
                      onChange={(event) =>
                        setForm({
                          ...form,
                          assignToReporter: event.target.checked,
                          assignUserId: event.target.checked ? "" : form.assignUserId,
                        })
                      }
                    />
                    {t("assignToReporter")}
                  </label>
                  <Field>
                    <FieldLabel htmlFor="automation-assign-user">{t("assignTo")}</FieldLabel>
                    <Select
                      disabled={form.assignToReporter}
                      id="automation-assign-user"
                      onChange={(event) => setForm({ ...form, assignUserId: event.target.value })}
                      value={form.assignUserId}
                    >
                      <option value="">{t("none")}</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="automation-priority">{t("setPriority")}</FieldLabel>
                  <Select
                    id="automation-priority"
                    onChange={(event) =>
                      setForm({ ...form, setPriority: event.target.value as Priority | "" })
                    }
                    value={form.setPriority}
                  >
                    <option value="">{t("none")}</option>
                    {priorities.map((priority) => (
                      <option key={priority} value={priority}>
                        {priorityLabel(issueT, priority)}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="automation-status">{t("setStatus")}</FieldLabel>
                  <Select
                    id="automation-status"
                    onChange={(event) => setForm({ ...form, setStatusId: event.target.value })}
                    value={form.setStatusId}
                  >
                    <option value="">{t("none")}</option>
                    {statuses.map((status) => (
                      <option key={status.id} value={status.id}>
                        {status.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="automation-notify">{t("notify")}</FieldLabel>
                  <Select
                    id="automation-notify"
                    onChange={(event) => setForm({ ...form, notifyUserId: event.target.value })}
                    value={form.notifyUserId}
                  >
                    <option value="">{t("none")}</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </fieldset>

            <div>
              <Button disabled={pending} type="submit" variant="primary">
                {pending ? t("creating") : t("create")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("existingTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-3)]">
          {rules.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("empty")}</p>
          ) : (
            rules.map((rule) => (
              <div
                className="flex flex-col gap-[var(--space-3)] rounded-lg border border-line-subtle p-[var(--space-4)] md:flex-row md:items-start md:justify-between"
                key={rule.id}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                    <strong className="text-[length:var(--text-sm)]">{rule.name}</strong>
                    <Badge variant={rule.enabled ? "accent" : "neutral"}>
                      {rule.enabled ? t("enabled") : t("disabled")}
                    </Badge>
                    <Badge variant="neutral">{triggerLabel(rule.trigger)}</Badge>
                  </div>
                  <p className="mt-[var(--space-2)] mb-0 text-[length:var(--text-sm)] text-fg-muted">
                    {rule.conditions.items.length === 0
                      ? t("anyIssue")
                      : rule.conditions.items
                          .map(conditionLabel)
                          .join(rule.conditions.mode === "all" ? " · " : ` ${t("or")} `)}
                  </p>
                  <p className="mt-[var(--space-1)] mb-0 text-[length:var(--text-sm)]">
                    {actionText(rule)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-[var(--space-2)]">
                  <Button
                    disabled={pending}
                    onClick={() => void toggle(rule)}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {rule.enabled ? t("disable") : t("enable")}
                  </Button>
                  <Button
                    disabled={pending}
                    onClick={() => void remove(rule)}
                    size="sm"
                    type="button"
                    variant="danger-ghost"
                  >
                    {t("delete")}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("previewTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-4)]">
          <div className="grid gap-[var(--space-3)] md:grid-cols-[1fr_1fr_auto]">
            <Field>
              <FieldLabel htmlFor="automation-preview-issue">{t("previewIssue")}</FieldLabel>
              <Select
                id="automation-preview-issue"
                onChange={(event) => setPreviewIssueId(event.target.value)}
                value={previewIssueId}
              >
                {issues.map((issue) => (
                  <option key={issue.id} value={issue.id}>
                    {issue.key} · {issue.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="automation-preview-trigger">{t("trigger")}</FieldLabel>
              <Select
                id="automation-preview-trigger"
                onChange={(event) => setPreviewTrigger(event.target.value as Trigger)}
                value={previewTrigger}
              >
                {triggers.map((trigger) => (
                  <option key={trigger} value={trigger}>
                    {triggerLabel(trigger)}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-end">
              <Button
                disabled={pending || !previewIssueId}
                onClick={() => void runPreview()}
                type="button"
                variant="secondary"
              >
                {t("preview")}
              </Button>
            </div>
          </div>

          {preview ? (
            <div className="flex flex-col gap-[var(--space-2)]">
              {preview.rules.length === 0 ? (
                <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("previewNone")}</p>
              ) : (
                preview.rules.map((entry) => (
                  <div
                    className="flex flex-wrap items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
                    key={entry.ruleId}
                  >
                    <Badge variant={entry.matched ? "success" : "neutral"}>
                      {entry.matched ? t("previewMatched") : t("previewSkipped")}
                    </Badge>
                    <span>{entry.ruleName}</span>
                    {entry.reason ? <span className="text-fg-subtle">{entry.reason}</span> : null}
                  </div>
                ))
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("runsTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-2)]">
          {runs.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("runsEmpty")}</p>
          ) : (
            runs.map((run) => (
              <div
                className="flex flex-wrap items-center gap-[var(--space-2)] border-b border-line-subtle pb-[var(--space-2)] text-[length:var(--text-sm)] last:border-0"
                key={run.id}
              >
                <Badge variant={run.status === "applied" ? "success" : "warning"}>
                  {run.status === "applied" ? t("runApplied") : t("runSkipped")}
                </Badge>
                <span>{run.ruleName ?? t("deletedRule")}</span>
                {run.issue ? (
                  <span className="font-[family-name:var(--font-mono)] text-fg-muted">
                    {run.issue.key}
                  </span>
                ) : null}
                <span className="text-fg-subtle">{triggerLabel(run.trigger as Trigger)}</span>
                {run.reason ? <span className="text-fg-subtle">{run.reason}</span> : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
