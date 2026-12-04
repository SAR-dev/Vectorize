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
  Toast,
} from "@app/ui";
import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { ProjectIssueTypeRow } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";

const baseTypes = ["epic", "story", "task", "bug", "subtask"] as const;

function baseTypeLabelKey(baseType: string): string {
  return `type${baseType.charAt(0).toUpperCase()}${baseType.slice(1)}`;
}

export function IssueTypeSettings({
  project,
  initialTypes,
}: {
  project: { id: string; key: string; name: string };
  initialTypes: ProjectIssueTypeRow[];
}) {
  const t = useTranslations("issueTypes");
  const issues = useTranslations("issues");
  const [types, setTypes] = useState(initialTypes);
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [baseType, setBaseType] = useState<(typeof baseTypes)[number]>("task");
  const [makeDefault, setMakeDefault] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [replacements, setReplacements] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    setTypes(initialTypes);
    setNames(Object.fromEntries(initialTypes.map((type) => [type.id, type.name])));
  }, [initialTypes]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    const rows = await trpc.projects.issueTypes.query({ projectId: project.id });
    setTypes(rows);
    setNames(Object.fromEntries(rows.map((type) => [type.id, type.name])));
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
    await run(async () => {
      await trpc.projects.createIssueType.mutate({
        projectId: project.id,
        key: key.trim(),
        name: name.trim(),
        baseType,
        isDefault: makeDefault,
      });
      setKey("");
      setName("");
      setMakeDefault(false);
    }, t("created"));
  }

  async function saveName(type: ProjectIssueTypeRow) {
    await run(async () => {
      await trpc.projects.updateIssueType.mutate({
        projectId: project.id,
        issueTypeId: type.id,
        name: (names[type.id] ?? type.name).trim(),
      });
    }, t("updated"));
  }

  async function setDefault(type: ProjectIssueTypeRow) {
    await run(async () => {
      await trpc.projects.updateIssueType.mutate({
        projectId: project.id,
        issueTypeId: type.id,
        isDefault: true,
      });
    }, t("updated"));
  }

  async function archive(type: ProjectIssueTypeRow) {
    await run(async () => {
      await trpc.projects.archiveIssueType.mutate({
        projectId: project.id,
        issueTypeId: type.id,
        replacementTypeId: type.isDefault ? replacements[type.id] || null : null,
      });
    }, t("updated"));
  }

  const activeTypes = types.filter((type) => !type.archivedAt);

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
                <FieldLabel htmlFor="issue-type-key">{t("key")}</FieldLabel>
                <Input
                  id="issue-type-key"
                  onChange={(event) => setKey(event.target.value)}
                  placeholder="spike"
                  required
                  value={key}
                />
              </Field>
              <Field className="min-w-[16rem] flex-1">
                <FieldLabel htmlFor="issue-type-name">{t("name")}</FieldLabel>
                <Input
                  id="issue-type-name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Spike"
                  required
                  value={name}
                />
              </Field>
              <Field className="min-w-[16rem] flex-1">
                <FieldLabel htmlFor="issue-type-base">{t("baseType")}</FieldLabel>
                <Select
                  id="issue-type-base"
                  onChange={(event) =>
                    setBaseType(event.target.value as (typeof baseTypes)[number])
                  }
                  value={baseType}
                >
                  {baseTypes.map((value) => (
                    <option key={value} value={value}>
                      {issues(baseTypeLabelKey(value))}
                    </option>
                  ))}
                </Select>
              </Field>
              <label
                className="flex items-center gap-[var(--space-2)] self-end text-[length:var(--text-sm)]"
                htmlFor="issue-type-default"
              >
                <Checkbox
                  checked={makeDefault}
                  id="issue-type-default"
                  onChange={(event) => setMakeDefault(event.target.checked)}
                />
                {t("default")}
              </label>
            </div>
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
          {types.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-fg-muted">{t("noTypes")}</p>
          ) : (
            <div className="flex flex-col gap-[var(--space-3)]">
              {types.map((type) => {
                const replacementOptions = activeTypes.filter(
                  (candidate) => candidate.id !== type.id,
                );
                return (
                  <div
                    className="flex flex-wrap items-end gap-[var(--space-3)] rounded-lg border border-line-subtle p-[var(--space-4)]"
                    key={type.id}
                  >
                    <div className="min-w-[12rem] flex-1">
                      <Field>
                        <FieldLabel htmlFor={`type-name-${type.id}`}>{t("name")}</FieldLabel>
                        <Input
                          disabled={Boolean(type.archivedAt)}
                          id={`type-name-${type.id}`}
                          onChange={(event) =>
                            setNames((current) => ({ ...current, [type.id]: event.target.value }))
                          }
                          value={names[type.id] ?? type.name}
                        />
                      </Field>
                    </div>
                    <div className="mono text-[length:var(--text-xs)] text-fg-subtle">
                      {type.key}
                    </div>
                    <Badge>{issues(baseTypeLabelKey(type.baseType))}</Badge>
                    {type.isDefault ? <Badge variant="accent">{t("default")}</Badge> : null}
                    {type.archivedAt ? <Badge variant="warning">{t("archived")}</Badge> : null}
                    {!type.archivedAt ? (
                      <>
                        <Button
                          disabled={pending}
                          onClick={() => void saveName(type)}
                          size="sm"
                          type="button"
                          variant="secondary"
                        >
                          {t("save")}
                        </Button>
                        {!type.isDefault ? (
                          <Button
                            disabled={pending}
                            onClick={() => void setDefault(type)}
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            {t("makeDefault")}
                          </Button>
                        ) : null}
                        {type.isDefault ? (
                          <Select
                            aria-label={t("replacement")}
                            className="max-w-[14rem]"
                            onChange={(event) =>
                              setReplacements((current) => ({
                                ...current,
                                [type.id]: event.target.value,
                              }))
                            }
                            value={replacements[type.id] ?? ""}
                          >
                            <option value="">{t("replacement")}</option>
                            {replacementOptions.map((candidate) => (
                              <option key={candidate.id} value={candidate.id}>
                                {candidate.name}
                              </option>
                            ))}
                          </Select>
                        ) : null}
                        <Button
                          disabled={pending || (type.isDefault && !replacements[type.id])}
                          onClick={() => void archive(type)}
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
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
