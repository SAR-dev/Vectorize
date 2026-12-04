"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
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
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent project-key">{project.key}</span>
            <h1 className="h1">{t("title")}</h1>
          </div>
          <p className="sub">{t("subtitle", { project: project.name })}</p>
        </div>
        <div className="row">
          <Link className="btn btn--sm" href={`/p/${project.key}/settings/workflow`}>
            {t("workflow")}
          </Link>
          <Link className="btn btn--sm" href={`/p/${project.key}/list`}>
            <ArrowLeft className="nav-icon" aria-hidden="true" />
            {t("back")}
          </Link>
        </div>
      </div>

      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      <section className="card card--wide">
        <h2 className="card-title">{t("addTitle")}</h2>
        <p className="card-copy">{t("addCopy")}</p>
        <form onSubmit={add}>
          <div className="row" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
            <label className="field" htmlFor="member-email" style={{ minWidth: 260 }}>
              <span className="label">{t("email")}</span>
              <input
                autoComplete="email"
                className="input"
                id="member-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="person@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <label className="field" htmlFor="member-role">
              <span className="label">{t("role")}</span>
              <select
                className="input"
                id="member-role"
                onChange={(event) => setRole(event.target.value as Role)}
                value={role}
              >
                <option value="viewer">{t("viewer")}</option>
                <option value="editor">{t("editor")}</option>
                <option value="admin">{t("admin")}</option>
              </select>
            </label>
            <button className="btn btn--primary" disabled={pending} type="submit">
              {pending ? t("adding") : t("add")}
            </button>
          </div>
        </form>
      </section>

      <section className="card card--wide" style={{ marginTop: "var(--space-5)" }}>
        <h2 className="card-title">{t("listTitle")}</h2>
        {members.length === 0 ? (
          <p className="subtle">{t("empty")}</p>
        ) : (
          <div className="stack">
            {members.map((member) => (
              <div className="list-row" key={member.id}>
                <span>
                  <strong>{member.name}</strong>
                  <span className="subtle"> {member.email}</span>
                  {member.id === currentUserId ? <span className="badge"> {t("you")}</span> : null}
                </span>
                <div className="row">
                  <select
                    aria-label={t("roleFor", { name: member.name })}
                    className="input"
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
                  </select>
                  <button
                    className="btn btn--ghost btn--sm"
                    disabled={pending}
                    onClick={() => void remove(member)}
                    type="button"
                  >
                    {t("remove")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
