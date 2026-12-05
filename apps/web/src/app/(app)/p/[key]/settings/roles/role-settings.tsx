"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Select,
  Toast,
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Role = {
  id: string;
  name: string;
  baseRole: "viewer" | "editor" | "admin";
  extraPermissions: string[];
  members: Array<{ id: string; name: string; email: string }>;
};

export function RoleSettings({
  projectId,
  initialRoles,
  permissions,
}: {
  projectId: string;
  initialRoles: Role[];
  permissions: string[];
}) {
  const t = useTranslations("roles");
  const permissionT = useTranslations("permissions");
  const [roles, setRoles] = useState(initialRoles);
  const [name, setName] = useState("");
  const [baseRole, setBaseRole] = useState<Role["baseRole"]>("viewer");
  const [selected, setSelected] = useState<string[]>([]);
  const [memberEmail, setMemberEmail] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    setRoles((await trpc.roles.list.query({ projectId })) as Role[]);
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
      await trpc.roles.create.mutate({
        projectId,
        name: name.trim(),
        baseRole,
        extraPermissions: selected,
      });
      setName("");
      setSelected([]);
      setNotice({ tone: "neutral", text: t("created") });
    });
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
            <p className="mt-[var(--space-2)] mb-0 text-[length:var(--text-sm)] text-fg-muted">
              {t("createCopy")}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-[var(--space-4)]" onSubmit={create}>
            <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="role-name">{t("name")}</FieldLabel>
                <Input
                  id="role-name"
                  onChange={(event) => setName(event.target.value)}
                  required
                  value={name}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="role-base">{t("baseRole")}</FieldLabel>
                <Select
                  id="role-base"
                  onChange={(event) => setBaseRole(event.target.value as Role["baseRole"])}
                  value={baseRole}
                >
                  <option value="viewer">{t("role_viewer")}</option>
                  <option value="editor">{t("role_editor")}</option>
                  <option value="admin">{t("role_admin")}</option>
                </Select>
              </Field>
            </div>
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-[var(--space-2)] text-[length:var(--text-sm)] font-[number:var(--weight-semibold)]">
                {t("extraPermissions")}
              </legend>
              <div className="grid gap-[var(--space-2)] sm:grid-cols-2 lg:grid-cols-3">
                {permissions.map((permission) => (
                  <label
                    className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
                    htmlFor={`role-permission-${permission}`}
                    key={permission}
                  >
                    <Checkbox
                      checked={selected.includes(permission)}
                      id={`role-permission-${permission}`}
                      onChange={(event) =>
                        setSelected(
                          event.target.checked
                            ? [...selected, permission]
                            : selected.filter((entry) => entry !== permission),
                        )
                      }
                    />
                    {permissionT(`action_${permission}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <Button disabled={pending} type="submit" variant="primary">
                {t("create")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {roles.length === 0 ? (
        <Card>
          <CardContent>
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("empty")}</p>
          </CardContent>
        </Card>
      ) : (
        roles.map((role) => (
          <Card key={role.id}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-[var(--space-2)]">
                <div>
                  <CardTitle>{role.name}</CardTitle>
                  <div className="mt-[var(--space-2)] flex flex-wrap gap-[var(--space-2)]">
                    <Badge variant="accent">{t(`role_${role.baseRole}`)}</Badge>
                    {role.extraPermissions.map((permission) => (
                      <Badge key={permission} variant="neutral">
                        {permissionT(`action_${permission}`)}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button
                  disabled={pending}
                  onClick={() =>
                    void run(() => trpc.roles.delete.mutate({ projectId, roleId: role.id }))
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
              <div className="flex flex-wrap items-end gap-[var(--space-2)]">
                <Field className="min-w-[16rem] flex-1">
                  <FieldLabel htmlFor={`role-member-${role.id}`}>{t("addMember")}</FieldLabel>
                  <Input
                    id={`role-member-${role.id}`}
                    onChange={(event) =>
                      setMemberEmail({ ...memberEmail, [role.id]: event.target.value })
                    }
                    placeholder="person@example.com"
                    type="email"
                    value={memberEmail[role.id] ?? ""}
                  />
                </Field>
                <Button
                  disabled={pending || !memberEmail[role.id]}
                  onClick={() =>
                    void run(async () => {
                      await trpc.roles.addMember.mutate({
                        projectId,
                        roleId: role.id,
                        email: memberEmail[role.id] ?? "",
                      });
                      setMemberEmail({ ...memberEmail, [role.id]: "" });
                    })
                  }
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t("add")}
                </Button>
              </div>
              {role.members.length === 0 ? (
                <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noMembers")}</p>
              ) : (
                role.members.map((member) => (
                  <div
                    className="flex flex-wrap items-center justify-between gap-[var(--space-2)] border-b border-line-subtle pb-[var(--space-2)] text-[length:var(--text-sm)] last:border-0"
                    key={member.id}
                  >
                    <span>
                      {member.name} · {member.email}
                    </span>
                    <Button
                      disabled={pending}
                      onClick={() =>
                        void run(() =>
                          trpc.roles.removeMember.mutate({
                            projectId,
                            roleId: role.id,
                            userId: member.id,
                          }),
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
        ))
      )}
    </div>
  );
}
