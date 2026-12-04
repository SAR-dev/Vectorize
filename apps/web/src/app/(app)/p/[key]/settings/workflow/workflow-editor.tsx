"use client";

import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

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
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent project-key">{project.key}</span>
            <h1 className="h1">{t("title")}</h1>
          </div>
          <p className="sub">{t("subtitle")}</p>
        </div>
        <div className="row">
          <Link className="btn btn--sm" href={`/p/${project.key}/settings/members`}>
            {t("members")}
          </Link>
          <Link className="btn btn--sm" href={`/p/${project.key}/settings/fields`}>
            {t("fields")}
          </Link>
          <Link className="btn" href={`/p/${project.key}/list`}>
            <ArrowLeft className="nav-icon" aria-hidden="true" />
            {t("backToIssues")}
          </Link>
        </div>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
      {notice && !error ? (
        <p className="badge badge--success" role="status">
          {notice}
        </p>
      ) : null}

      <section className="card card--wide" style={{ marginTop: "var(--space-5)" }}>
        <h2 className="card-title">{t("statuses")}</h2>
        <div className="workflow-list" style={{ marginTop: "var(--space-4)" }}>
          {statuses.map((status) => (
            <div className="workflow-row" key={status.id}>
              <label className="workflow-name">
                <span className="label">{t("name")}</span>
                <input
                  className="input"
                  disabled={saving}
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
              </label>

              <label className="workflow-category">
                <span className="label">{t("category")}</span>
                <select
                  className="input"
                  disabled={saving}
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
                </select>
              </label>

              <label className="workflow-wip">
                <span className="label">{t("wipLimit")}</span>
                <input
                  className="input"
                  defaultValue={status.wipLimit ?? ""}
                  disabled={saving}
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
              </label>

              <label className="workflow-initial">
                <input
                  checked={status.boardHidden}
                  disabled={saving}
                  onChange={(event) =>
                    void run(() =>
                      trpc.workflows.updateStatus.mutate({
                        statusId: status.id,
                        boardHidden: event.target.checked,
                      }),
                    )
                  }
                  type="checkbox"
                />
                {t("hideOnBoard")}
              </label>

              <label className="workflow-initial">
                <input
                  checked={status.isInitial}
                  disabled={saving}
                  name="initial-status"
                  onChange={() =>
                    void run(() => trpc.workflows.setInitial.mutate({ statusId: status.id }))
                  }
                  type="radio"
                />
                {t("initial")}
              </label>

              <button
                className="btn btn--ghost btn--sm"
                disabled={saving}
                onClick={() => {
                  setDeletingId(status.id);
                  setReplacementId(
                    statuses.find((candidate) => candidate.id !== status.id)?.id ?? "",
                  );
                }}
                type="button"
              >
                <Trash2 className="nav-icon" aria-hidden="true" />
                {t("delete")}
              </button>
            </div>
          ))}
        </div>

        {deletingId ? (
          <div className="notice" style={{ marginTop: "var(--space-4)" }}>
            <div className="row">
              <label className="field" htmlFor="replacement-status" style={{ margin: 0 }}>
                <span className="label">{t("replacement")}</span>
                <select
                  className="input"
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
                </select>
              </label>
              <button
                className="btn btn--primary btn--sm"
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
                type="button"
              >
                {t("confirmDelete")}
              </button>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => setDeletingId(null)}
                type="button"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        <div className="row" style={{ marginTop: "var(--space-5)" }}>
          <input
            className="input"
            onChange={(event) => setNewName(event.target.value)}
            placeholder={t("name")}
            value={newName}
          />
          <select
            className="input"
            onChange={(event) => setNewCategory(event.target.value as StatusCategory)}
            value={newCategory}
          >
            <option value="todo">{t("todo")}</option>
            <option value="in_progress">{t("inProgress")}</option>
            <option value="done">{t("done")}</option>
          </select>
          <button
            className="btn"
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
          >
            <Plus className="nav-icon" aria-hidden="true" />
            {t("addStatus")}
          </button>
        </div>
      </section>

      <section className="card card--wide" style={{ marginTop: "var(--space-6)" }}>
        <h2 className="card-title">{t("matrix")}</h2>
        <p className="card-copy">{t("matrixCopy")}</p>

        <div className="matrix-wrap">
          <table className="matrix">
            <thead>
              <tr>
                <th scope="col"> </th>
                {statuses.map((status) => (
                  <th key={status.id} scope="col">
                    {status.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...statuses, { id: "*", name: t("anyStatus") }].map((from) => (
                <tr key={from.id}>
                  <th scope="row">{from.name}</th>
                  {statuses.map((to) => {
                    const fromId = from.id === "*" ? null : from.id;
                    const transition = transitionMap.get(`${fromId ?? "*"}:${to.id}`);
                    const disabled = fromId === to.id;

                    return (
                      <td key={to.id}>
                        <input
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
                          type="checkbox"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="card-title" style={{ marginTop: "var(--space-6)" }}>
          {t("rules")}
        </h3>
        <div className="stack" style={{ marginTop: "var(--space-3)" }}>
          {transitions.length === 0 ? <p className="subtle">{t("matrixCopy")}</p> : null}
          {transitions.map((transition) => (
            <div className="row" key={transition.id}>
              <span className="mono subtle">
                {statuses.find((status) => status.id === transition.fromStatusId)?.name ??
                  t("anyStatus")}{" "}
                → {statuses.find((status) => status.id === transition.toStatusId)?.name}
              </span>
              <label className="chip">
                <input
                  checked={Boolean(transition.rules.requireAssignee)}
                  disabled={saving}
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
                  type="checkbox"
                />
                {t("requireAssignee")}
              </label>
              <label className="chip">
                <input
                  checked={Boolean(transition.rules.requireComment)}
                  disabled={saving}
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
                  type="checkbox"
                />
                {t("requireComment")}
              </label>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
