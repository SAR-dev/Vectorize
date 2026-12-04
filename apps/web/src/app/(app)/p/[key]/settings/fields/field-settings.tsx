"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { trpc } from "@/lib/trpc";

type Component = { id: string; name: string; leadName: string | null };
type Version = {
  id: string;
  name: string;
  releaseDate: string | null;
  releasedAt: string | null;
  total: number;
  done: number;
};

export function FieldSettings({
  project,
  components: initialComponents,
  versions: initialVersions,
}: {
  project: { id: string; key: string; name: string };
  components: Component[];
  versions: Version[];
}) {
  const t = useTranslations("fields");
  const [components, setComponents] = useState(initialComponents);
  const [versions, setVersions] = useState(initialVersions);
  const [componentName, setComponentName] = useState("");
  const [versionName, setVersionName] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [nextComponents, nextVersions] = await Promise.all([
      trpc.projects.components.query({ projectId: project.id }),
      trpc.projects.versions.query({ projectId: project.id }),
    ]);
    setComponents(nextComponents as Component[]);
    setVersions(nextVersions as Version[]);
  }, [project.id]);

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

  async function addComponent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      await trpc.projects.createComponent.mutate({ projectId: project.id, name: componentName });
      setComponentName("");
    }, t("componentAdded"));
  }

  async function addVersion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      await trpc.projects.createVersion.mutate({
        projectId: project.id,
        name: versionName,
        releaseDate: releaseDate || null,
      });
      setVersionName("");
      setReleaseDate("");
    }, t("versionAdded"));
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
          <Link className="btn btn--sm" href={`/p/${project.key}/settings/members`}>
            {t("members")}
          </Link>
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

      <div className="grid">
        <section className="card card--wide">
          <h2 className="card-title">{t("componentsTitle")}</h2>
          <p className="card-copy">{t("componentsCopy")}</p>
          <form onSubmit={addComponent}>
            <div className="row" style={{ alignItems: "flex-end" }}>
              <label className="field" htmlFor="component-name" style={{ flex: 1 }}>
                <span className="label">{t("name")}</span>
                <input
                  className="input"
                  id="component-name"
                  onChange={(event) => setComponentName(event.target.value)}
                  required
                  value={componentName}
                />
              </label>
              <button className="btn btn--primary" disabled={pending} type="submit">
                {t("addComponent")}
              </button>
            </div>
          </form>
          {components.length === 0 ? (
            <p className="subtle">{t("noComponents")}</p>
          ) : (
            <div className="stack" style={{ marginTop: "var(--space-4)" }}>
              {components.map((component) => (
                <div className="list-row" key={component.id}>
                  <span>
                    <strong>{component.name}</strong>
                    {component.leadName ? (
                      <span className="subtle"> · {component.leadName}</span>
                    ) : null}
                  </span>
                  <button
                    className="btn btn--ghost btn--sm"
                    disabled={pending}
                    onClick={() =>
                      void run(
                        () => trpc.projects.deleteComponent.mutate({ componentId: component.id }),
                        t("deleted"),
                      )
                    }
                    type="button"
                  >
                    {t("delete")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card card--wide">
          <h2 className="card-title">{t("versionsTitle")}</h2>
          <p className="card-copy">{t("versionsCopy")}</p>
          <form onSubmit={addVersion}>
            <div className="row" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
              <label className="field" htmlFor="version-name" style={{ flex: 1, minWidth: 200 }}>
                <span className="label">{t("name")}</span>
                <input
                  className="input"
                  id="version-name"
                  onChange={(event) => setVersionName(event.target.value)}
                  required
                  value={versionName}
                />
              </label>
              <label className="field" htmlFor="version-date">
                <span className="label">{t("releaseDate")}</span>
                <input
                  className="input"
                  id="version-date"
                  onChange={(event) => setReleaseDate(event.target.value)}
                  type="date"
                  value={releaseDate}
                />
              </label>
              <button className="btn btn--primary" disabled={pending} type="submit">
                {t("addVersion")}
              </button>
            </div>
          </form>
          {versions.length === 0 ? (
            <p className="subtle">{t("noVersions")}</p>
          ) : (
            <div className="stack" style={{ marginTop: "var(--space-4)" }}>
              {versions.map((version) => (
                <div className="list-row" key={version.id}>
                  <span>
                    <strong>{version.name}</strong>
                    <span className="subtle">
                      {" "}
                      · {version.done}/{version.total} {t("done")}
                      {version.releaseDate ? ` · ${version.releaseDate}` : ""}
                      {version.releasedAt ? ` · ${t("released")}` : ""}
                    </span>
                  </span>
                  <div className="row">
                    {!version.releasedAt ? (
                      <button
                        className="btn btn--ghost btn--sm"
                        disabled={pending}
                        onClick={() =>
                          void run(
                            () => trpc.projects.releaseVersion.mutate({ versionId: version.id }),
                            t("versionReleased"),
                          )
                        }
                        type="button"
                      >
                        {t("release")}
                      </button>
                    ) : null}
                    <button
                      className="btn btn--ghost btn--sm"
                      disabled={pending}
                      onClick={() =>
                        void run(
                          () => trpc.projects.deleteVersion.mutate({ versionId: version.id }),
                          t("deleted"),
                        )
                      }
                      type="button"
                    >
                      {t("delete")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
