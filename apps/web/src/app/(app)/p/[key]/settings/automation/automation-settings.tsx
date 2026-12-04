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
type Rule = {
  id: string;
  name: string;
  enabled: boolean;
  conditionIssueTypeId: string | null;
  conditionPriority: Priority | null;
  assignUserId: string | null;
  assignToReporter: boolean;
  setPriority: Priority | null;
  setStatusId: string | null;
  notifyUserId: string | null;
};
type Option = { id: string; name: string };

const priorities: Priority[] = ["lowest", "low", "medium", "high", "highest"];

const emptyForm = {
  name: "",
  conditionIssueTypeId: "",
  conditionPriority: "" as Priority | "",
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
  issueTypes,
  statuses,
  members,
}: {
  projectId: string;
  initialRules: Rule[];
  issueTypes: Option[];
  statuses: Array<Option & { category: string }>;
  members: Option[];
}) {
  const t = useTranslations("automation");
  const issueT = useTranslations("issues");
  const [rules, setRules] = useState(initialRules);
  const [form, setForm] = useState(emptyForm);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    setRules(await trpc.automation.list.query({ projectId }));
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      await trpc.automation.create.mutate({
        projectId,
        name: form.name.trim(),
        conditionIssueTypeId: form.conditionIssueTypeId || null,
        conditionPriority: (form.conditionPriority || null) as Priority | null,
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

  function conditionText(rule: Rule): string {
    const type = issueTypes.find((entry) => entry.id === rule.conditionIssueTypeId);
    const parts: string[] = [];
    if (type) parts.push(t("typeCondition", { type: type.name }));
    if (rule.conditionPriority) {
      parts.push(
        t("priorityCondition", { priority: priorityLabel(issueT, rule.conditionPriority) }),
      );
    }
    return parts.length > 0 ? parts.join(" · ") : t("anyIssue");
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

            <div className="grid gap-[var(--space-4)] md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="automation-condition-type">{t("conditionType")}</FieldLabel>
                <Select
                  id="automation-condition-type"
                  onChange={(event) =>
                    setForm({ ...form, conditionIssueTypeId: event.target.value })
                  }
                  value={form.conditionIssueTypeId}
                >
                  <option value="">{t("anyType")}</option>
                  {issueTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="automation-condition-priority">
                  {t("conditionPriority")}
                </FieldLabel>
                <Select
                  id="automation-condition-priority"
                  onChange={(event) =>
                    setForm({
                      ...form,
                      conditionPriority: event.target.value as Priority | "",
                    })
                  }
                  value={form.conditionPriority}
                >
                  <option value="">{t("anyPriority")}</option>
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {priorityLabel(issueT, priority)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <fieldset className="m-0 flex flex-col gap-[var(--space-3)] border-0 p-0">
              <legend className="mb-[var(--space-2)] text-[length:var(--text-sm)] font-[number:var(--weight-semibold)]">
                {t("actions")}
              </legend>
              <div className="grid gap-[var(--space-4)] md:grid-cols-2">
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
                  </div>
                  <p className="mt-[var(--space-2)] mb-0 text-[length:var(--text-sm)] text-fg-muted">
                    {t("whenCopy", { condition: conditionText(rule) })}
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
    </div>
  );
}
