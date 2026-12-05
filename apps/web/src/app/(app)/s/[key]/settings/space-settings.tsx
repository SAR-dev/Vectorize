"use client";

import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "@app/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type Member = {
  id: string;
  name: string | null;
  email: string;
  role: "viewer" | "editor" | "admin";
};

type Access = "private" | "view" | "edit";

export function SpaceSettings({
  space,
  members,
}: {
  space: {
    id: string;
    key: string;
    name: string;
    description: string | null;
    defaultRole: "viewer" | "editor" | "admin" | null;
    archived: boolean;
  };
  members: Member[];
}) {
  const t = useTranslations("spaces");
  const router = useRouter();
  const [name, setName] = useState(space.name);
  const [description, setDescription] = useState(space.description ?? "");
  const [access, setAccess] = useState<Access>(
    space.defaultRole === "editor" ? "edit" : space.defaultRole === "viewer" ? "view" : "private",
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, success: string) {
    if (pending) {
      return;
    }

    setPending(true);
    setError(null);
    setNotice(null);

    try {
      await action();
      setNotice(success);
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not save the changes");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHeader description={t("settingsCopy")} eyebrow={space.key} title={t("settings")} />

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
        <CardTitle>{t("general")}</CardTitle>
        <form
          className="mt-[var(--space-5)] flex flex-col gap-[var(--space-4)]"
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () =>
                trpc.spaces.update.mutate({
                  spaceId: space.id,
                  name,
                  description: description.trim() || null,
                  defaultRole: access === "edit" ? "editor" : access === "view" ? "viewer" : null,
                }),
              t("saved"),
            );
          }}
        >
          <Field>
            <FieldLabel htmlFor="space-name">{t("name")}</FieldLabel>
            <Input
              disabled={space.archived}
              id="space-name"
              onChange={(event) => setName(event.target.value)}
              value={name}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="space-description">{t("description")}</FieldLabel>
            <Textarea
              disabled={space.archived}
              id="space-description"
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              value={description}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="space-access">{t("access")}</FieldLabel>
            <Select
              disabled={space.archived}
              id="space-access"
              onChange={(event) => setAccess(event.target.value as Access)}
              value={access}
            >
              <option value="private">{t("private")}</option>
              <option value="view">{t("view")}</option>
              <option value="edit">{t("edit")}</option>
            </Select>
          </Field>
          <div>
            <Button disabled={pending || space.archived} type="submit" variant="primary">
              {t("save")}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="mb-[var(--space-5)] p-[var(--space-6)]">
        <CardTitle>{t("members")}</CardTitle>
        <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
          {members.map((member) => (
            <div
              className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
              key={member.id}
            >
              <span>
                <strong>{member.name ?? member.email}</strong>
                <span className="text-fg-subtle"> {member.email}</span>
              </span>
              <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                <Select
                  aria-label={`${t("role")}: ${member.email}`}
                  className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
                  disabled={pending || space.archived}
                  onChange={(event) => {
                    const role = event.target.value as Member["role"];
                    void run(
                      () =>
                        trpc.spaces.updateMember.mutate({
                          spaceId: space.id,
                          userId: member.id,
                          role,
                        }),
                      t("saved"),
                    );
                  }}
                  value={member.role}
                >
                  <option value="viewer">{t("viewer")}</option>
                  <option value="editor">{t("editor")}</option>
                  <option value="admin">{t("admin")}</option>
                </Select>
                <Button
                  disabled={pending || space.archived}
                  onClick={() =>
                    void run(
                      () =>
                        trpc.spaces.removeMember.mutate({
                          spaceId: space.id,
                          userId: member.id,
                        }),
                      t("saved"),
                    )
                  }
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  {t("remove")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-[var(--space-6)]">
        <CardTitle>{t("dangerZone")}</CardTitle>
        <CardDescription className="mt-[var(--space-2)]">
          {space.archived ? t("archivedCopy") : t("archiveCopy")}
        </CardDescription>
        <div className="mt-[var(--space-4)]">
          <Button
            disabled={pending}
            onClick={() =>
              void run(
                () =>
                  trpc.spaces.archive.mutate({
                    spaceId: space.id,
                    archived: !space.archived,
                  }),
                t("saved"),
              )
            }
            type="button"
            variant="secondary"
          >
            {space.archived ? t("unarchive") : t("archive")}
          </Button>
        </div>
      </Card>
    </>
  );
}
