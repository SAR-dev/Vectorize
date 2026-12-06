"use client";

import {
  Badge,
  Button,
  Card,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@app/ui";
import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import "./workflow.css";

type StatusCategory = "todo" | "in_progress" | "done";

type WorkflowStatus = {
  id: string;
  name: string;
  category: StatusCategory;
  color: string | null;
  position: number;
  isInitial: boolean;
  wipLimit: number | null;
  boardHidden: boolean;
};

type WorkflowTransition = {
  id: string;
  fromStatusId: string | null;
  toStatusId: string;
  rules: { requireAssignee?: boolean; requireComment?: boolean };
};

export function WorkflowEditor({
  project,
  statuses: initialStatuses,
  transitions: initialTransitions,
}: {
  project: { id: string; key: string; name: string };
  statuses: WorkflowStatus[];
  transitions: WorkflowTransition[];
}) {
  const t = useTranslations("workflow");
  const [statuses, setStatuses] = useState(initialStatuses);
  const [transitions, setTransitions] = useState(initialTransitions);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<StatusCategory>("todo");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [replacementId, setReplacementId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function reload() {
    const next = await trpc.workflows.get.query({ projectId: project.id });
    setStatuses(next.statuses);
    setTransitions(next.transitions);
  }

  async function run(action: () => Promise<unknown>, message = t("saved")) {
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      await action();
      await reload();
      setNotice(message);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not save the workflow");
    } finally {
      setSaving(false);
    }
  }

  const transitionMap = new Map(
    transitions.map((transition) => [
      `${transition.fromStatusId ?? "*"}:${transition.toStatusId}`,
      transition,
    ]),
  );

  return (
    <>
      <PageHeader description={t("subtitle")} eyebrow={project.key} title={t("title")} />

      {error ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {notice && !error ? (
        <Badge className="mb-[var(--space-4)]" role="status" variant="success">
          {notice}
        </Badge>
      ) : null}

      <Card className="mb-[var(--space-5)] p-[var(--space-6)]">
        <CardTitle>{t("statuses")}</CardTitle>
        <div className="workflow-list mt-[var(--space-4)]">
          {statuses.map((status) => (
            <div className="workflow-row" key={status.id}>
              <Field className="workflow-name">
                <FieldLabel htmlFor={`status-name-${status.id}`}>{t("name")}</FieldLabel>
                <Input
                  disabled={saving}
                  id={`status-name-${status.id}`}
                  onBlur={(event) => {
                    const name = event.target.value.trim();
                    if (name && name !== status.name) {
                      void run(() =>
                        trpc.workflows.updateStatus.mutate({ statusId: status.id, name }),
                      );
                    }
                  }}
                  value={status.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setStatuses((current) =>
                      current.map((item) => (item.id === status.id ? { ...item, name } : item)),
                    );
                  }}
                />
              </Field>

              <Field className="workflow-category">
                <FieldLabel htmlFor={`status-category-${status.id}`}>{t("category")}</FieldLabel>
                <Select
                  disabled={saving}
                  id={`status-category-${status.id}`}
                  onChange={(event) => {
                    const category = event.target.value as StatusCategory;
                    void run(() =>
                      trpc.workflows.updateStatus.mutate({ statusId: status.id, category }),
                    );
                  }}
                  value={status.category}
                >
                  <option value="todo">{t("todo")}</option>
                  <option value="in_progress">{t("inProgress")}</option>
                  <option value="done">{t("done")}</option>
                </Select>
              </Field>

              <Field className="workflow-wip">
                <FieldLabel htmlFor={`status-wip-${status.id}`}>{t("wipLimit")}</FieldLabel>
                <Input
                  defaultValue={status.wipLimit ?? ""}
                  disabled={saving}
                  id={`status-wip-${status.id}`}
                  min={1}
                  onBlur={(event) => {
                    const value = event.target.value.trim();
                    const wipLimit = value ? Number(value) : null;
                    if (wipLimit !== status.wipLimit) {
                      void run(() =>
                        trpc.workflows.updateStatus.mutate({ statusId: status.id, wipLimit }),
                      );
                    }
                  }}
                  type="number"
                />
              </Field>

              <div className="workflow-initial flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]">
                <Checkbox
                  checked={status.boardHidden}
                  disabled={saving}
                  id={`status-hidden-${status.id}`}
                  onChange={(event) =>
                    void run(() =>
                      trpc.workflows.updateStatus.mutate({
                        statusId: status.id,
                        boardHidden: event.target.checked,
                      }),
                    )
                  }
                />
                <FieldLabel htmlFor={`status-hidden-${status.id}`}>{t("hideOnBoard")}</FieldLabel>
              </div>

              <div className="workflow-initial flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]">
                <input
                  checked={status.isInitial}
                  className="size-4 cursor-pointer rounded-full accent-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={saving}
                  id={`status-initial-${status.id}`}
                  name="initial-status"
                  onChange={() =>
                    void run(() => trpc.workflows.setInitial.mutate({ statusId: status.id }))
                  }
                  type="radio"
                />
                <FieldLabel htmlFor={`status-initial-${status.id}`}>{t("initial")}</FieldLabel>
              </div>

              <Button
                disabled={saving}
                onClick={() => {
                  setDeletingId(status.id);
                  setReplacementId(
                    statuses.find((candidate) => candidate.id !== status.id)?.id ?? "",
                  );
                }}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                {t("delete")}
              </Button>
            </div>
          ))}
        </div>

        {deletingId ? (
          <div className="mt-[var(--space-4)] rounded-md border border-line-subtle bg-subtle p-[var(--space-4)]">
            <div className="flex flex-wrap items-end gap-[var(--space-3)]">
              <Field>
                <FieldLabel htmlFor="replacement-status">{t("replacement")}</FieldLabel>
                <Select
                  className="w-auto"
                  id="replacement-status"
                  onChange={(event) => setReplacementId(event.target.value)}
                  value={replacementId}
                >
                  {statuses
                    .filter((status) => status.id !== deletingId)
                    .map((status) => (
                      <option key={status.id} value={status.id}>
                        {status.name}
                      </option>
                    ))}
                </Select>
              </Field>
              <Button
                disabled={saving || !replacementId}
                onClick={() =>
                  void run(async () => {
                    await trpc.workflows.deleteStatus.mutate({
                      statusId: deletingId,
                      replacementStatusId: replacementId,
                    });
                    setDeletingId(null);
                  })
                }
                size="sm"
                type="button"
                variant="primary"
              >
                {t("confirmDelete")}
              </Button>
              <Button onClick={() => setDeletingId(null)} size="sm" type="button" variant="ghost">
                Cancel
              </Button>
            </div>
          </div>
        ) : null}

        <div className="mt-[var(--space-4)] flex flex-wrap items-end gap-[var(--space-3)]">
          <Input
            aria-label={t("name")}
            className="w-[20rem] max-w-full"
            onChange={(event) => setNewName(event.target.value)}
            placeholder={t("name")}
            value={newName}
          />
          <Select
            aria-label={t("category")}
            className="w-auto"
            onChange={(event) => setNewCategory(event.target.value as StatusCategory)}
            value={newCategory}
          >
            <option value="todo">{t("todo")}</option>
            <option value="in_progress">{t("inProgress")}</option>
            <option value="done">{t("done")}</option>
          </Select>
          <Button
            disabled={saving || !newName.trim()}
            onClick={() =>
              void run(async () => {
                await trpc.workflows.createStatus.mutate({
                  projectId: project.id,
                  name: newName,
                  category: newCategory,
                });
                setNewName("");
              })
            }
            type="button"
            variant="secondary"
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            {t("addStatus")}
          </Button>
        </div>
      </Card>

      <Card className="p-[var(--space-6)]">
        <CardTitle>{t("matrix")}</CardTitle>
        <p className="m-0 mt-[var(--space-2)] text-[length:var(--text-sm)] text-fg-muted">
          {t("matrixCopy")}
        </p>

        <div className="matrix-wrap mt-[var(--space-4)] overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col"> </TableHead>
                {statuses.map((status) => (
                  <TableHead key={status.id} scope="col">
                    {status.name}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...statuses, { id: "*", name: t("anyStatus") }].map((from) => (
                <TableRow key={from.id}>
                  <TableHead scope="row">{from.name}</TableHead>
                  {statuses.map((to) => {
                    const fromId = from.id === "*" ? null : from.id;
                    const transition = transitionMap.get(`${fromId ?? "*"}:${to.id}`);
                    const disabled = fromId === to.id;

                    return (
                      <TableCell className="text-center" key={to.id}>
                        <Checkbox
                          aria-label={`${from.name} to ${to.name}`}
                          checked={Boolean(transition)}
                          disabled={saving || disabled}
                          onChange={(event) =>
                            void run(() =>
                              trpc.workflows.setTransition.mutate({
                                projectId: project.id,
                                fromStatusId: fromId,
                                toStatusId: to.id,
                                enabled: event.target.checked,
                                rules: transition?.rules,
                              }),
                            )
                          }
                        />
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <CardTitle className="mt-[var(--space-6)] text-[length:var(--text-md)]">
          {t("rules")}
        </CardTitle>
        <div className="mt-[var(--space-3)] flex flex-col gap-[var(--space-2)]">
          {transitions.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("matrixCopy")}</p>
          ) : null}
          {transitions.map((transition) => (
            <div className="flex flex-wrap items-center gap-[var(--space-3)]" key={transition.id}>
              <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                {statuses.find((status) => status.id === transition.fromStatusId)?.name ??
                  t("anyStatus")}{" "}
                → {statuses.find((status) => status.id === transition.toStatusId)?.name}
              </span>
              <div className="flex items-center gap-[var(--space-2)] text-[length:var(--text-xs)]">
                <Checkbox
                  checked={Boolean(transition.rules.requireAssignee)}
                  disabled={saving}
                  id={`rule-assignee-${transition.id}`}
                  onChange={(event) =>
                    void run(() =>
                      trpc.workflows.setTransition.mutate({
                        projectId: project.id,
                        fromStatusId: transition.fromStatusId,
                        toStatusId: transition.toStatusId,
                        enabled: true,
                        rules: {
                          ...transition.rules,
                          requireAssignee: event.target.checked,
                        },
                      }),
                    )
                  }
                />
                <FieldLabel htmlFor={`rule-assignee-${transition.id}`}>
                  {t("requireAssignee")}
                </FieldLabel>
              </div>
              <div className="flex items-center gap-[var(--space-2)] text-[length:var(--text-xs)]">
                <Checkbox
                  checked={Boolean(transition.rules.requireComment)}
                  disabled={saving}
                  id={`rule-comment-${transition.id}`}
                  onChange={(event) =>
                    void run(() =>
                      trpc.workflows.setTransition.mutate({
                        projectId: project.id,
                        fromStatusId: transition.fromStatusId,
                        toStatusId: transition.toStatusId,
                        enabled: true,
                        rules: {
                          ...transition.rules,
                          requireComment: event.target.checked,
                        },
                      }),
                    )
                  }
                />
                <FieldLabel htmlFor={`rule-comment-${transition.id}`}>
                  {t("requireComment")}
                </FieldLabel>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
