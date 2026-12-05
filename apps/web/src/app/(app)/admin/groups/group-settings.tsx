"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  Select,
  Toast,
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Group = Awaited<ReturnType<typeof trpc.groups.list.query>>[number];
type GroupDetail = Awaited<ReturnType<typeof trpc.groups.get.query>>;

export function GroupSettings({
  initialGroups,
  projects,
  spaces,
}: {
  initialGroups: Group[];
  projects: Array<{ id: string; key: string; name: string }>;
  spaces: Array<{ id: string; key: string; name: string }>;
}) {
  const t = useTranslations("groups");
  const [groups, setGroups] = useState(initialGroups);
  const [selectedId, setSelectedId] = useState<string>(initialGroups[0]?.id ?? "");
  const [detail, setDetail] = useState<GroupDetail | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [resourceType, setResourceType] = useState<"project" | "space">("project");
  const [resourceId, setResourceId] = useState(projects[0]?.id ?? spaces[0]?.id ?? "");
  const [role, setRole] = useState<"viewer" | "editor" | "admin">("viewer");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  const loadDetail = useCallback(async (groupId: string) => {
    if (!groupId) {
      setDetail(null);
      return;
    }
    setDetail(await trpc.groups.get.query({ groupId }));
  }, []);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    try {
      await action();
      setGroups(await trpc.groups.list.query());
      await loadDetail(selectedId);
      setNotice({ tone: "neutral", text: t("title") });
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
      const created = await trpc.groups.create.mutate({ name: name.trim() });
      setName("");
      setSelectedId(created.id);
    });
  }

  async function addMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(() => trpc.groups.addMember.mutate({ groupId: selectedId, email: email.trim() }));
    setEmail("");
  }

  async function assign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(() =>
      trpc.groups.assignRole.mutate({
        groupId: selectedId,
        resourceType,
        resourceId,
        role,
      }),
    );
  }

  const resources = resourceType === "project" ? projects : spaces;

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {notice ? (
        <Toast role={notice.tone === "danger" ? "alert" : "status"} tone={notice.tone}>
          {notice.text}
        </Toast>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t("create")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-wrap items-end gap-[var(--space-3)]" onSubmit={create}>
            <Field className="min-w-[16rem] flex-1">
              <FieldLabel htmlFor="group-name">{t("name")}</FieldLabel>
              <Input
                id="group-name"
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </Field>
            <Button disabled={pending} type="submit" variant="primary">
              {pending ? t("creating") : t("create")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-4)]">
          {groups.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-fg-muted">{t("noGroups")}</p>
          ) : (
            <div className="flex flex-wrap gap-[var(--space-2)]">
              {groups.map((group) => (
                <Button
                  key={group.id}
                  onClick={() => setSelectedId(group.id)}
                  size="sm"
                  type="button"
                  variant={group.id === selectedId ? "primary" : "secondary"}
                >
                  {group.name} · {group.memberCount}
                </Button>
              ))}
            </div>
          )}

          {detail ? (
            <div className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-2">
              <div className="flex flex-col gap-[var(--space-3)] rounded-lg border border-line-subtle p-[var(--space-4)]">
                <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {t("members")}
                </h3>
                <form
                  className="flex flex-wrap items-end gap-[var(--space-3)]"
                  onSubmit={addMember}
                >
                  <Field className="min-w-[12rem] flex-1">
                    <FieldLabel htmlFor="group-member-email">{t("email")}</FieldLabel>
                    <Input
                      id="group-member-email"
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      type="email"
                      value={email}
                    />
                  </Field>
                  <Button disabled={pending} size="sm" type="submit" variant="secondary">
                    {t("addMember")}
                  </Button>
                </form>
                {detail.members.length === 0 ? (
                  <p className="text-[length:var(--text-sm)] text-fg-muted">{t("noMembers")}</p>
                ) : (
                  detail.members.map((member) => (
                    <div
                      className="flex items-center justify-between gap-[var(--space-2)]"
                      key={member.id}
                    >
                      <span className="truncate text-[length:var(--text-sm)]">
                        {member.name ?? member.email}
                      </span>
                      <Button
                        onClick={() =>
                          void run(() =>
                            trpc.groups.removeMember.mutate({
                              groupId: selectedId,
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
              </div>

              <div className="flex flex-col gap-[var(--space-3)] rounded-lg border border-line-subtle p-[var(--space-4)]">
                <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
                  {t("roles")}
                </h3>
                <form className="flex flex-wrap items-end gap-[var(--space-3)]" onSubmit={assign}>
                  <Field className="min-w-[8rem]">
                    <FieldLabel htmlFor="group-resource-type">{t("resource")}</FieldLabel>
                    <Select
                      id="group-resource-type"
                      onChange={(event) => {
                        const next = event.target.value as "project" | "space";
                        setResourceType(next);
                        const list = next === "project" ? projects : spaces;
                        setResourceId(list[0]?.id ?? "");
                      }}
                      value={resourceType}
                    >
                      <option value="project">{t("project")}</option>
                      <option value="space">{t("space")}</option>
                    </Select>
                  </Field>
                  <Field className="min-w-[10rem] flex-1">
                    <FieldLabel htmlFor="group-resource">{t("resource")}</FieldLabel>
                    <Select
                      id="group-resource"
                      onChange={(event) => setResourceId(event.target.value)}
                      value={resourceId}
                    >
                      {resources.map((resource) => (
                        <option key={resource.id} value={resource.id}>
                          {resource.key} · {resource.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field className="min-w-[7rem]">
                    <FieldLabel htmlFor="group-role">{t("role")}</FieldLabel>
                    <Select
                      id="group-role"
                      onChange={(event) => setRole(event.target.value as typeof role)}
                      value={role}
                    >
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </Field>
                  <Button
                    disabled={pending || !resourceId}
                    size="sm"
                    type="submit"
                    variant="secondary"
                  >
                    {t("assign")}
                  </Button>
                </form>
                {detail.roles.length === 0 ? (
                  <p className="text-[length:var(--text-sm)] text-fg-muted">{t("noRoles")}</p>
                ) : (
                  detail.roles.map((entry) => {
                    const resource =
                      entry.resourceType === "project"
                        ? projects.find((project) => project.id === entry.resourceId)
                        : spaces.find((space) => space.id === entry.resourceId);
                    return (
                      <div
                        className="flex items-center justify-between gap-[var(--space-2)]"
                        key={entry.id}
                      >
                        <span className="truncate text-[length:var(--text-sm)]">
                          {resource ? `${resource.key} · ${resource.name}` : entry.resourceId} ·{" "}
                          {entry.role}
                        </span>
                        <Button
                          onClick={() =>
                            void run(() => trpc.groups.removeRole.mutate({ roleId: entry.id }))
                          }
                          size="sm"
                          type="button"
                          variant="danger-ghost"
                        >
                          {t("remove")}
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
