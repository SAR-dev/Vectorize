"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  IconButton,
  Input,
  Select,
  Toast,
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Level = {
  id: string;
  name: string;
  description: string | null;
  members: Array<{ id: string; userId: string | null; groupId: string | null; name: string }>;
};

export function SecurityLevelSettings({
  projectId,
  initialLevels,
  members,
  groups,
  defaultLevelId,
}: {
  projectId: string;
  initialLevels: Level[];
  defaultLevelId: string | null;
  members: Array<{ id: string; name: string }>;
  groups: Array<{ id: string; name: string }>;
}) {
  const t = useTranslations("securityLevels");
  const [levels, setLevels] = useState(initialLevels);
  const [defaultLevel, setDefaultLevel] = useState(defaultLevelId ?? "");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);
  const [memberChoice, setMemberChoice] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    setLevels((await trpc.permissions.levels.query({ projectId })) as Level[]);
  }

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    try {
      await action();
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

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      await trpc.permissions.createLevel.mutate({
        projectId,
        name: name.trim(),
        description: description.trim() || null,
      });
      setName("");
      setDescription("");
      setNotice({ tone: "neutral", text: t("created") });
    });
  }

  async function addMember(levelId: string) {
    const choice = memberChoice[levelId];
    if (!choice) return;
    const [kind, id] = choice.split(":");
    await run(() =>
      trpc.permissions.addLevelMember.mutate({
        projectId,
        levelId,
        userId: kind === "user" ? id : null,
        groupId: kind === "group" ? id : null,
      }),
    );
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
          <CardTitle>{t("defaultTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-[var(--space-3)]">
          <Field className="min-w-[16rem] flex-1">
            <FieldLabel htmlFor="security-default-level">{t("defaultLevel")}</FieldLabel>
            <Select
              id="security-default-level"
              onChange={(event) => {
                const levelId = event.target.value || null;
                setDefaultLevel(levelId ?? "");
                void run(() => trpc.permissions.setDefaultLevel.mutate({ projectId, levelId }));
              }}
              value={defaultLevel}
            >
              <option value="">{t("none")}</option>
              {levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name}
                </option>
              ))}
            </Select>
          </Field>
          <p className="m-0 max-w-[32rem] text-[length:var(--text-sm)] text-fg-muted">
            {t("defaultCopy")}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("createTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-wrap items-end gap-[var(--space-3)]" onSubmit={create}>
            <Field className="min-w-[14rem] flex-1">
              <FieldLabel htmlFor="security-level-name">{t("name")}</FieldLabel>
              <Input
                id="security-level-name"
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </Field>
            <Field className="min-w-[16rem] flex-1">
              <FieldLabel htmlFor="security-level-description">{t("description")}</FieldLabel>
              <Input
                id="security-level-description"
                onChange={(event) => setDescription(event.target.value)}
                value={description}
              />
            </Field>
            <Button disabled={pending} type="submit" variant="primary">
              {pending ? t("creating") : t("create")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {levels.length === 0 ? (
        <Card>
          <CardContent>
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("empty")}</p>
          </CardContent>
        </Card>
      ) : (
        levels.map((level) => (
          <Card key={level.id}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-[var(--space-2)]">
                <div>
                  <CardTitle>{level.name}</CardTitle>
                  {level.description ? (
                    <p className="mt-[var(--space-2)] mb-0 text-[length:var(--text-sm)] text-fg-muted">
                      {level.description}
                    </p>
                  ) : null}
                </div>
                <Button
                  disabled={pending}
                  onClick={() =>
                    void run(() =>
                      trpc.permissions.deleteLevel.mutate({ projectId, levelId: level.id }),
                    )
                  }
                  size="sm"
                  type="button"
                  variant="danger-ghost"
                >
                  {t("delete")}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-[var(--space-3)]">
              <div className="flex flex-wrap items-end gap-[var(--space-3)]">
                <Field className="min-w-[16rem] flex-1">
                  <FieldLabel htmlFor={`security-member-${level.id}`}>{t("addMember")}</FieldLabel>
                  <Select
                    id={`security-member-${level.id}`}
                    onChange={(event) =>
                      setMemberChoice({ ...memberChoice, [level.id]: event.target.value })
                    }
                    value={memberChoice[level.id] ?? ""}
                  >
                    <option value="">{t("choose")}</option>
                    <optgroup label={t("people")}>
                      {members.map((member) => (
                        <option key={member.id} value={`user:${member.id}`}>
                          {member.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={t("groups")}>
                      {groups.map((group) => (
                        <option key={group.id} value={`group:${group.id}`}>
                          {group.name}
                        </option>
                      ))}
                    </optgroup>
                  </Select>
                </Field>
                <Button
                  disabled={pending || !memberChoice[level.id]}
                  onClick={() => void addMember(level.id)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t("add")}
                </Button>
              </div>

              {level.members.length === 0 ? (
                <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noMembers")}</p>
              ) : (
                <div className="flex flex-wrap gap-[var(--space-2)]">
                  {level.members.map((member) => (
                    <span
                      className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-3)] py-[var(--space-1)] text-[length:var(--text-xs)]"
                      key={member.id}
                    >
                      {member.name}
                      <IconButton
                        label={`${t("remove")} ${member.name}`}
                        size="icon-sm"
                        variant="danger-ghost"
                        onClick={() =>
                          void run(() =>
                            trpc.permissions.removeLevelMember.mutate({
                              projectId,
                              levelId: level.id,
                              memberId: member.id,
                            }),
                          )
                        }
                        type="button"
                      >
                        ×
                      </IconButton>
                    </span>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
