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
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Role = "viewer" | "editor" | "admin";

type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export function ProjectMembers({
  project,
  members: initialMembers,
  currentUserId,
}: {
  project: { id: string; key: string; name: string };
  members: Member[];
  currentUserId: string;
}) {
  const t = useTranslations("members");
  const [members, setMembers] = useState(initialMembers);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const rows = await trpc.projects.members.query({ projectId: project.id });
    setMembers(rows as Member[]);
  }, [project.id]);

  useEffect(() => {
    setMembers(initialMembers);
  }, [initialMembers]);

  async function run(action: () => Promise<unknown>, message: string) {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      await reload();
      setNotice(message);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("error"));
    } finally {
      setPending(false);
    }
  }

  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      await trpc.projects.addMember.mutate({ projectId: project.id, email, role });
      setEmail("");
    }, t("added"));
  }

  async function remove(member: Member) {
    if (!window.confirm(t("confirmRemove", { name: member.name }))) {
      return;
    }
    await run(
      () => trpc.projects.removeMember.mutate({ projectId: project.id, userId: member.id }),
      t("removed"),
    );
  }

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />

      {notice ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted"
          role="status"
        >
          {notice}
        </p>
      ) : null}
      {error ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <Card className="mb-[var(--space-5)] p-[var(--space-6)]">
        <CardTitle>{t("addTitle")}</CardTitle>
        <CardDescription className="mt-[var(--space-2)]">{t("addCopy")}</CardDescription>
        <form className="mt-[var(--space-5)]" onSubmit={add}>
          <div className="flex items-end gap-[var(--space-3)]">
            <Field className="flex-1">
              <FieldLabel htmlFor="member-email">{t("email")}</FieldLabel>
              <Input
                autoComplete="email"
                id="member-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="person@example.com"
                required
                type="email"
                value={email}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="member-role">{t("role")}</FieldLabel>
              <Select
                id="member-role"
                onChange={(event) => setRole(event.target.value as Role)}
                value={role}
              >
                <option value="viewer">{t("viewer")}</option>
                <option value="editor">{t("editor")}</option>
                <option value="admin">{t("admin")}</option>
              </Select>
            </Field>
            <Button disabled={pending} type="submit" variant="primary">
              {pending ? t("adding") : t("add")}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-[var(--space-6)]">
        <CardTitle>{t("listTitle")}</CardTitle>
        {members.length === 0 ? (
          <CardDescription className="mt-[var(--space-3)]">{t("empty")}</CardDescription>
        ) : (
          <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
            {members.map((member) => (
              <div
                className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                key={member.id}
              >
                <span>
                  <strong>{member.name}</strong>
                  <span className="text-fg-subtle"> {member.email}</span>
                  {member.id === currentUserId ? <Badge> {t("you")}</Badge> : null}
                </span>
                <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                  <Select
                    aria-label={t("roleFor", { name: member.name })}
                    className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
                    disabled={pending || member.id === currentUserId}
                    onChange={(event) =>
                      void run(
                        () =>
                          trpc.projects.updateMember.mutate({
                            projectId: project.id,
                            userId: member.id,
                            role: event.target.value as Role,
                          }),
                        t("saved"),
                      )
                    }
                    value={member.role}
                  >
                    <option value="viewer">{t("viewer")}</option>
                    <option value="editor">{t("editor")}</option>
                    <option value="admin">{t("admin")}</option>
                  </Select>
                  <Button
                    disabled={pending}
                    onClick={() => void remove(member)}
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
        )}
      </Card>
    </>
  );
}
