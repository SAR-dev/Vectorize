"use client";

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
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent mono">{space.key}</span>
            <h1 className="h1">{t("settings")}</h1>
          </div>
          <p className="sub">{t("settingsCopy")}</p>
        </div>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
      {notice && !error ? (
        <p className="badge badge--success" role="status">
          {notice}
        </p>
      ) : null}

      <section className="card card--wide">
        <h2 className="card-title">{t("general")}</h2>
        <form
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
          <label className="field" htmlFor="space-name">
            <span className="label">{t("name")}</span>
            <input
              className="input"
              disabled={space.archived}
              id="space-name"
              onChange={(event) => setName(event.target.value)}
              value={name}
            />
          </label>
          <label className="field" htmlFor="space-description">
            <span className="label">{t("description")}</span>
            <textarea
              className="input"
              disabled={space.archived}
              id="space-description"
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              value={description}
            />
          </label>
          <label className="field" htmlFor="space-access">
            <span className="label">{t("access")}</span>
            <select
              className="input"
              disabled={space.archived}
              id="space-access"
              onChange={(event) => setAccess(event.target.value as Access)}
              value={access}
            >
              <option value="private">{t("private")}</option>
              <option value="view">{t("view")}</option>
              <option value="edit">{t("edit")}</option>
            </select>
          </label>
          <button className="btn btn--primary" disabled={pending || space.archived} type="submit">
            {t("save")}
          </button>
        </form>
      </section>

      <section className="card card--wide" style={{ marginTop: "var(--space-5)" }}>
        <h2 className="card-title">{t("members")}</h2>
        <div className="stack">
          {members.map((member) => (
            <div className="list-row" key={member.id}>
              <span>
                <strong>{member.name ?? member.email}</strong>
                <span className="subtle"> {member.email}</span>
              </span>
              <div className="row">
                <select
                  aria-label={`${t("role")}: ${member.email}`}
                  className="input"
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
                </select>
                <button
                  className="btn btn--ghost btn--sm"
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
                  type="button"
                >
                  {t("remove")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card card--wide" style={{ marginTop: "var(--space-5)" }}>
        <h2 className="card-title">{t("dangerZone")}</h2>
        <p className="subtle">{space.archived ? t("archivedCopy") : t("archiveCopy")}</p>
        <button
          className="btn"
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
        >
          {space.archived ? t("unarchive") : t("archive")}
        </button>
      </section>
    </>
  );
}
