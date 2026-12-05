"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Select,
  Textarea,
  Toast,
} from "@app/ui";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { ProjectFieldRow } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";

const fieldTypes = [
  "text",
  "textarea",
  "number",
  "select",
  "multi_select",
  "date",
  "checkbox",
  "user",
  "url",
] as const;

function fieldTypeLabelKey(type: string): string {
  const parts = type.split("_");
  return `type${parts.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("")}`;
}

function optionsText(field: ProjectFieldRow): string {
  const config = field.config as { options?: Array<{ label?: string }> };
  return (config.options ?? []).map((option) => option.label ?? "").join("\n");
}

function configFromText(field: ProjectFieldRow, text: string): Record<string, unknown> | undefined {
  if (field.type !== "select" && field.type !== "multi_select") {
    return undefined;
  }

  const existing = (field.config as { options?: Array<{ id?: string }> }).options ?? [];
  const options = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((label, index) => ({
      ...(existing[index]?.id ? { id: existing[index].id } : {}),
      label,
    }));

  return { options };
}

export function CustomFieldSettings({
  project,
  initialFields,
}: {
  project: { id: string; key: string; name: string };
  initialFields: ProjectFieldRow[];
}) {
  const t = useTranslations("customFields");
  const [fields, setFields] = useState(initialFields);
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<(typeof fieldTypes)[number]>("text");
  const [required, setRequired] = useState(false);
  const [options, setOptions] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const [requiredById, setRequiredById] = useState<Record<string, boolean>>({});
  const [optionsById, setOptionsById] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    setFields(initialFields);
    setNames(Object.fromEntries(initialFields.map((field) => [field.id, field.name])));
    setRequiredById(Object.fromEntries(initialFields.map((field) => [field.id, field.required])));
    setOptionsById(
      Object.fromEntries(initialFields.map((field) => [field.id, optionsText(field)])),
    );
  }, [initialFields]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    const rows = await trpc.projects.fields.query({ projectId: project.id });
    setFields(rows);
    setNames(Object.fromEntries(rows.map((field) => [field.id, field.name])));
    setRequiredById(Object.fromEntries(rows.map((field) => [field.id, field.required])));
    setOptionsById(Object.fromEntries(rows.map((field) => [field.id, optionsText(field)])));
  }

  async function run(action: () => Promise<unknown>, message: string) {
    setPending(true);
    setNotice(null);
    try {
      await action();
      await reload();
      setNotice({ tone: "neutral", text: message });
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const config =
      (type === "select" || type === "multi_select") && options.trim()
        ? {
            options: options
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((label) => ({ label })),
          }
        : undefined;

    await run(async () => {
      await trpc.projects.createField.mutate({
        projectId: project.id,
        key: key.trim(),
        name: name.trim(),
        type,
        required,
        config,
      });
      setKey("");
      setName("");
      setRequired(false);
      setOptions("");
    }, t("created"));
  }

  async function save(field: ProjectFieldRow) {
    await run(async () => {
      const text = optionsById[field.id] ?? optionsText(field);
      await trpc.projects.updateField.mutate({
        projectId: project.id,
        fieldId: field.id,
        name: (names[field.id] ?? field.name).trim(),
        required: requiredById[field.id] ?? field.required,
        config: configFromText(field, text),
      });
    }, t("updated"));
  }

  async function archive(field: ProjectFieldRow) {
    await run(async () => {
      await trpc.projects.archiveField.mutate({
        projectId: project.id,
        fieldId: field.id,
      });
    }, t("updated"));
  }

  async function move(field: ProjectFieldRow, direction: -1 | 1) {
    const active = fields.filter((row) => !row.archivedAt).map((row) => row.id);
    const index = active.indexOf(field.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= active.length) {
      return;
    }

    const next = [...active];
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) {
      return;
    }
    next[index] = swap;
    next[target] = current;

    await run(async () => {
      await trpc.projects.reorderFields.mutate({ projectId: project.id, fieldIds: next });
    }, t("updated"));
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
            <CardDescription>{t("subtitle", { project: project.name })}</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-[var(--space-4)]" onSubmit={create}>
            <div className="flex flex-wrap gap-[var(--space-4)]">
              <Field className="min-w-[16rem] flex-1">
                <FieldLabel htmlFor="field-key">{t("key")}</FieldLabel>
                <Input
                  id="field-key"
                  onChange={(event) => setKey(event.target.value)}
                  placeholder="severity"
                  required
                  value={key}
                />
              </Field>
              <Field className="min-w-[16rem] flex-1">
                <FieldLabel htmlFor="field-name">{t("name")}</FieldLabel>
                <Input
                  id="field-name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Severity"
                  required
                  value={name}
                />
              </Field>
              <Field className="min-w-[16rem] flex-1">
                <FieldLabel htmlFor="field-type">{t("type")}</FieldLabel>
                <Select
                  id="field-type"
                  onChange={(event) => setType(event.target.value as (typeof fieldTypes)[number])}
                  value={type}
                >
                  {fieldTypes.map((value) => (
                    <option key={value} value={value}>
                      {t(fieldTypeLabelKey(value))}
                    </option>
                  ))}
                </Select>
              </Field>
              <label
                className="flex items-center gap-[var(--space-2)] self-end text-[length:var(--text-sm)]"
                htmlFor="field-required"
              >
                <Checkbox
                  checked={required}
                  id="field-required"
                  onChange={(event) => setRequired(event.target.checked)}
                />
                {t("required")}
              </label>
            </div>
            {type === "select" || type === "multi_select" ? (
              <Field>
                <FieldLabel htmlFor="field-options">{t("options")}</FieldLabel>
                <Textarea
                  id="field-options"
                  onChange={(event) => setOptions(event.target.value)}
                  placeholder={t("optionsPlaceholder")}
                  rows={4}
                  value={options}
                />
                <span className="text-[length:var(--text-xs)] text-fg-subtle">
                  {t("optionsHint")}
                </span>
              </Field>
            ) : null}
            <div>
              <Button loading={pending} type="submit" variant="primary">
                <Plus aria-hidden="true" />
                {pending ? t("creating") : t("create")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {fields.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-fg-muted">{t("noFields")}</p>
          ) : (
            <div className="flex flex-col gap-[var(--space-3)]">
              {fields.map((field) => {
                const isChoice = field.type === "select" || field.type === "multi_select";
                return (
                  <div
                    className="flex flex-col gap-[var(--space-3)] rounded-lg border border-line-subtle p-[var(--space-4)]"
                    key={field.id}
                  >
                    <div className="flex flex-wrap items-end gap-[var(--space-3)]">
                      <div className="min-w-[12rem] flex-1">
                        <Field>
                          <FieldLabel htmlFor={`field-name-${field.id}`}>{t("name")}</FieldLabel>
                          <Input
                            disabled={Boolean(field.archivedAt)}
                            id={`field-name-${field.id}`}
                            onChange={(event) =>
                              setNames((current) => ({
                                ...current,
                                [field.id]: event.target.value,
                              }))
                            }
                            value={names[field.id] ?? field.name}
                          />
                        </Field>
                      </div>
                      <div className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                        {field.key}
                      </div>
                      <Badge>{t(fieldTypeLabelKey(field.type))}</Badge>
                      {field.archivedAt ? <Badge variant="warning">{t("archived")}</Badge> : null}
                      {!field.archivedAt ? (
                        <>
                          <label
                            className="flex items-center gap-[var(--space-2)] self-end text-[length:var(--text-sm)]"
                            htmlFor={`field-required-${field.id}`}
                          >
                            <Checkbox
                              checked={requiredById[field.id] ?? field.required}
                              id={`field-required-${field.id}`}
                              onChange={(event) =>
                                setRequiredById((current) => ({
                                  ...current,
                                  [field.id]: event.target.checked,
                                }))
                              }
                            />
                            {t("required")}
                          </label>
                          <Button
                            disabled={pending}
                            onClick={() => void save(field)}
                            size="sm"
                            type="button"
                            variant="secondary"
                          >
                            {t("save")}
                          </Button>
                          <Button
                            disabled={pending}
                            onClick={() => void move(field, -1)}
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            <ArrowUp aria-hidden="true" />
                            <span className="visually-hidden">{t("moveUp")}</span>
                          </Button>
                          <Button
                            disabled={pending}
                            onClick={() => void move(field, 1)}
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            <ArrowDown aria-hidden="true" />
                            <span className="visually-hidden">{t("moveDown")}</span>
                          </Button>
                          <Button
                            disabled={pending}
                            onClick={() => void archive(field)}
                            size="sm"
                            type="button"
                            variant="danger-ghost"
                          >
                            <Trash2 aria-hidden="true" />
                            {t("archive")}
                          </Button>
                        </>
                      ) : null}
                    </div>
                    {isChoice && !field.archivedAt ? (
                      <Field>
                        <FieldLabel htmlFor={`field-options-${field.id}`}>
                          {t("options")}
                        </FieldLabel>
                        <Textarea
                          id={`field-options-${field.id}`}
                          onChange={(event) =>
                            setOptionsById((current) => ({
                              ...current,
                              [field.id]: event.target.value,
                            }))
                          }
                          rows={4}
                          value={optionsById[field.id] ?? optionsText(field)}
                        />
                        <span className="text-[length:var(--text-xs)] text-fg-subtle">
                          {t("optionsHint")}
                        </span>
                      </Field>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
