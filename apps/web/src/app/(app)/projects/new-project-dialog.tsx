"use client";

import {
  normalizeProjectKey,
  type ProjectAccess,
  projectKeyError,
  suggestProjectKey,
} from "@app/core/project-key";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  Input,
  Select,
} from "@app/ui";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";

type WorkflowId = "simple" | "dev" | "bug_triage";

export function NewProjectDialog({ label }: { label?: string }) {
  const t = useTranslations("projects");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button variant="primary">
          <Plus className="size-4 shrink-0" aria-hidden="true" />
          {label ?? t("newProject")}
        </Button>
      </DialogTrigger>

      <DialogContent closeLabel={common("cancel")}>
        <DialogTitle>{t("dialogTitle")}</DialogTitle>
        <DialogDescription>{t("dialogCopy")}</DialogDescription>

        <CreateProjectForm
          onCancel={() => setOpen(false)}
          onCreated={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      </DialogContent>
    </Dialog>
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
      <Field className="mb-[var(--space-4)]">
        <FieldLabel htmlFor="project-name">{t("name")}</FieldLabel>
        <Input
          id="project-name"
          maxLength={120}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder={t("namePlaceholder")}
          ref={nameRef}
          required
          value={name}
        />
      </Field>

      <Field className="mb-[var(--space-4)]">
        <FieldLabel htmlFor="project-key">{t("key")}</FieldLabel>
        <Input
          aria-describedby="project-key-hint"
          aria-invalid={Boolean(keyProblem) || undefined}
          className="font-[family-name:var(--font-mono)]"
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
        <span className="text-[length:var(--text-xs)] text-fg-subtle" id="project-key-hint">
          {t("keyHint")}
        </span>
        {keyProblem ? (
          <span className="text-[length:var(--text-xs)] text-danger" role="alert">
            {keyProblem === "KEY_RESERVED" ? t("keyReserved") : t("keyInvalid")}
          </span>
        ) : null}
      </Field>

      <div
        className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1"
        style={{ gap: "var(--space-4)" }}
      >
        <Field className="col-span-6">
          <FieldLabel htmlFor="project-workflow">{t("workflow")}</FieldLabel>
          <Select
            id="project-workflow"
            onChange={(event) => setWorkflow(event.target.value as WorkflowId)}
            value={workflow}
          >
            <option value="simple">{t("workflowSimple")}</option>
            <option value="dev">{t("workflowDev")}</option>
            <option value="bug_triage">{t("workflowBugTriage")}</option>
          </Select>
        </Field>

        <Field className="col-span-6">
          <FieldLabel htmlFor="project-access">{t("access")}</FieldLabel>
          <Select
            id="project-access"
            onChange={(event) => setAccess(event.target.value as ProjectAccess)}
            value={access}
          >
            <option value="private">{t("accessPrivate")}</option>
            <option value="view">{t("accessView")}</option>
            <option value="edit">{t("accessEdit")}</option>
          </Select>
        </Field>
      </div>

      {error ? (
        <p
          className="m-0 mt-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div
        className="flex flex-wrap items-center gap-[var(--space-3)]"
        style={{ justifyContent: "flex-end", marginTop: "var(--space-5)" }}
      >
        <Button onClick={onCancel} type="button" variant="secondary">
          {common("cancel")}
        </Button>
        <Button disabled={!canSubmit} type="submit" variant="primary">
          {pending ? t("creating") : t("createProject")}
        </Button>
      </div>
    </form>
  );
}
