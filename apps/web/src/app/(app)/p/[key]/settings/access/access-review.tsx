"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Select,
  Toast,
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Role = "viewer" | "editor" | "admin";
type Grant = { id: string; groupId: string; groupName: string; role: Role; memberCount: number };

export function AccessReview({
  projectId,
  members,
  grants: initialGrants,
  groups,
  defaultRole,
}: {
  projectId: string;
  members: Array<{ id: string; name: string; email: string; role: Role }>;
  grants: Grant[];
  groups: Array<{ id: string; name: string }>;
  defaultRole: Role | null;
}) {
  const t = useTranslations("accessReview");
  const [grants, setGrants] = useState(initialGrants);
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "");
  const [role, setRole] = useState<Role>("viewer");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    setGrants((await trpc.groups.projectGrants.query({ projectId })) as Grant[]);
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

  async function assign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupId) return;
    await run(() => trpc.groups.assignProjectRole.mutate({ projectId, groupId, role }));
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
          <CardTitle>{t("peopleTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-2)]">
          {members.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noPeople")}</p>
          ) : (
            members.map((member) => (
              <div
                className="flex flex-wrap items-center justify-between gap-[var(--space-2)] border-b border-line-subtle pb-[var(--space-2)] text-[length:var(--text-sm)] last:border-0"
                key={member.id}
              >
                <div>
                  <div>{member.name}</div>
                  <div className="text-[length:var(--text-xs)] text-fg-subtle">{member.email}</div>
                </div>
                <Badge variant={member.role === "admin" ? "accent" : "neutral"}>
                  {t(`role_${member.role}`)}
                </Badge>
              </div>
            ))
          )}
          <p className="m-0 text-[length:var(--text-xs)] text-fg-subtle">
            {defaultRole
              ? t("defaultAccess", { role: t(`role_${defaultRole}`) })
              : t("privateProject")}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("groupsTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-3)]">
          <form className="flex flex-wrap items-end gap-[var(--space-3)]" onSubmit={assign}>
            <Field className="min-w-[14rem] flex-1">
              <FieldLabel htmlFor="access-group">{t("group")}</FieldLabel>
              <Select
                id="access-group"
                onChange={(event) => setGroupId(event.target.value)}
                value={groupId}
              >
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field className="min-w-[9rem]">
              <FieldLabel htmlFor="access-role">{t("role")}</FieldLabel>
              <Select
                id="access-role"
                onChange={(event) => setRole(event.target.value as Role)}
                value={role}
              >
                <option value="viewer">{t("role_viewer")}</option>
                <option value="editor">{t("role_editor")}</option>
                <option value="admin">{t("role_admin")}</option>
              </Select>
            </Field>
            <Button disabled={pending || !groupId} type="submit" variant="secondary">
              {t("grant")}
            </Button>
          </form>

          {grants.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noGroups")}</p>
          ) : (
            grants.map((grant) => (
              <div
                className="flex flex-wrap items-center justify-between gap-[var(--space-2)] border-b border-line-subtle pb-[var(--space-2)] text-[length:var(--text-sm)] last:border-0"
                key={grant.id}
              >
                <span>
                  {grant.groupName} · {t(`role_${grant.role}`)} ·{" "}
                  {t("memberCount", { count: grant.memberCount })}
                </span>
                <Button
                  disabled={pending}
                  onClick={() =>
                    void run(() =>
                      trpc.groups.removeProjectRole.mutate({ projectId, grantId: grant.id }),
                    )
                  }
                  size="sm"
                  type="button"
                  variant="danger-ghost"
                >
                  {t("remove")}
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
