"use client";

import {
  normalizeProjectKey,
  type ProjectAccess,
  projectKeyError,
  suggestProjectKey,
} from "@app/core/project-key";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";

type WorkflowId = "simple" | "dev" | "bug_triage";

export function NewProjectDialog({ label }: { label?: string }) {
  const t = useTranslations("projects");
  const common = useTranslations("common");
  const router = useRouter();
  const titleId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button className="btn btn--primary" onClick={() => setOpen(true)} type="button">
        <Plus className="nav-icon" aria-hidden="true" />
        {label ?? t("newProject")}
      </button>

      {open ? (
        <div className="modal-backdrop" role="presentation">
          <div aria-labelledby={titleId} aria-modal="true" className="modal" role="dialog">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <h2 className="h2" id={titleId} style={{ margin: 0 }}>
                  {t("dialogTitle")}
                </h2>
                <p className="sub">{t("dialogCopy")}</p>
              </div>
              <button
                aria-label={common("cancel")}
                className="btn btn--ghost btn--sm"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X className="nav-icon" aria-hidden="true" />
              </button>
            </div>

            <CreateProjectForm
              onCancel={() => setOpen(false)}
              onCreated={() => {
                setOpen(false);
                router.refresh();
              }}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

function CreateProjectForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: () => void;
}) {
  const t = useTranslations("projects");
  const common = useTranslations("common");
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyEdited, setKeyEdited] = useState(false);
  const [workflow, setWorkflow] = useState<WorkflowId>("simple");
  const [access, setAccess] = useState<ProjectAccess>("edit");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const normalizedKey = normalizeProjectKey(key);
  const keyProblem = normalizedKey ? projectKeyError(normalizedKey) : null;
  const canSubmit = name.trim().length > 0 && normalizedKey.length >= 2 && !keyProblem && !pending;

  function onNameChange(value: string) {
    setName(value);

    if (!keyEdited) {
      setKey(suggestProjectKey(value));
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      await trpc.projects.create.mutate({
        name,
        key: normalizedKey,
        workflow,
        access,
      });
      onCreated();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the project");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} style={{ marginTop: "var(--space-6)" }}>
      <label className="field" htmlFor="project-name">
        <span className="label">{t("name")}</span>
        <input
          className="input"
          id="project-name"
          maxLength={120}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder={t("namePlaceholder")}
          ref={nameRef}
          required
          value={name}
        />
      </label>

      <label className="field" htmlFor="project-key">
        <span className="label">{t("key")}</span>
        <input
          aria-describedby="project-key-hint"
          className="input mono"
          id="project-key"
          maxLength={10}
          onChange={(event) => {
            setKeyEdited(true);
            setKey(normalizeProjectKey(event.target.value));
          }}
          pattern="[A-Z][A-Z0-9]{1,9}"
          required
          value={key}
        />
        <span className="subtle" id="project-key-hint" style={{ fontSize: "var(--text-xs)" }}>
          {t("keyHint")}
        </span>
        {keyProblem ? (
          <span className="field-error" role="alert">
            {keyProblem === "KEY_RESERVED" ? t("keyReserved") : t("keyInvalid")}
          </span>
        ) : null}
      </label>

      <div className="grid" style={{ gap: "var(--space-4)" }}>
        <label className="field" htmlFor="project-workflow" style={{ gridColumn: "span 6" }}>
          <span className="label">{t("workflow")}</span>
          <select
            className="input"
            id="project-workflow"
            onChange={(event) => setWorkflow(event.target.value as WorkflowId)}
            value={workflow}
          >
            <option value="simple">{t("workflowSimple")}</option>
            <option value="dev">{t("workflowDev")}</option>
            <option value="bug_triage">{t("workflowBugTriage")}</option>
          </select>
        </label>

        <label className="field" htmlFor="project-access" style={{ gridColumn: "span 6" }}>
          <span className="label">{t("access")}</span>
          <select
            className="input"
            id="project-access"
            onChange={(event) => setAccess(event.target.value as ProjectAccess)}
            value={access}
          >
            <option value="private">{t("accessPrivate")}</option>
            <option value="view">{t("accessView")}</option>
            <option value="edit">{t("accessEdit")}</option>
          </select>
        </label>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      <div className="row" style={{ justifyContent: "flex-end", marginTop: "var(--space-5)" }}>
        <button className="btn" onClick={onCancel} type="button">
          {common("cancel")}
        </button>
        <button className="btn btn--primary" disabled={!canSubmit} type="submit">
          {pending ? t("creating") : t("createProject")}
        </button>
      </div>
    </form>
  );
}
