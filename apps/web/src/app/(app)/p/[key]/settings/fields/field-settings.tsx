"use client";

import {
  Button,
  Card,
  CardDescription,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  PageHeader,
} from "@app/ui";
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

      <div className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1">
        <Card className="col-span-12 p-[var(--space-6)]">
          <CardTitle>{t("componentsTitle")}</CardTitle>
          <CardDescription className="mt-[var(--space-2)]">{t("componentsCopy")}</CardDescription>
          <form className="mt-[var(--space-5)]" onSubmit={addComponent}>
            <div className="flex items-end gap-[var(--space-3)]">
              <Field className="flex-1">
                <FieldLabel htmlFor="component-name">{t("name")}</FieldLabel>
                <Input
                  id="component-name"
                  onChange={(event) => setComponentName(event.target.value)}
                  required
                  value={componentName}
                />
              </Field>
              <Button disabled={pending} type="submit" variant="primary">
                {t("addComponent")}
              </Button>
            </div>
          </form>
          {components.length === 0 ? (
            <p className="text-fg-subtle">{t("noComponents")}</p>
          ) : (
            <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
              {components.map((component) => (
                <div
                  className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                  key={component.id}
                >
                  <span>
                    <strong>{component.name}</strong>
                    {component.leadName ? (
                      <span className="text-fg-subtle"> · {component.leadName}</span>
                    ) : null}
                  </span>
                  <Button
                    disabled={pending}
                    onClick={() =>
                      void run(
                        () => trpc.projects.deleteComponent.mutate({ componentId: component.id }),
                        t("deleted"),
                      )
                    }
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    {t("delete")}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="col-span-12 p-[var(--space-6)]">
          <CardTitle>{t("versionsTitle")}</CardTitle>
          <CardDescription className="mt-[var(--space-2)]">{t("versionsCopy")}</CardDescription>
          <form className="mt-[var(--space-5)]" onSubmit={addVersion}>
            <div className="flex items-end gap-[var(--space-3)]">
              <Field className="flex-1">
                <FieldLabel htmlFor="version-name">{t("name")}</FieldLabel>
                <Input
                  id="version-name"
                  onChange={(event) => setVersionName(event.target.value)}
                  required
                  value={versionName}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="version-date">{t("releaseDate")}</FieldLabel>
                <Input
                  id="version-date"
                  onChange={(event) => setReleaseDate(event.target.value)}
                  type="date"
                  value={releaseDate}
                />
              </Field>
              <Button disabled={pending} type="submit" variant="primary">
                {t("addVersion")}
              </Button>
            </div>
          </form>
          {versions.length === 0 ? (
            <p className="text-fg-subtle">{t("noVersions")}</p>
          ) : (
            <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
              {versions.map((version) => (
                <div
                  className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                  key={version.id}
                >
                  <span>
                    <strong>{version.name}</strong>
                    <span className="text-fg-subtle">
                      {" "}
                      · {version.done}/{version.total} {t("done")}
                      {version.releaseDate ? ` · ${version.releaseDate}` : ""}
                      {version.releasedAt ? ` · ${t("released")}` : ""}
                    </span>
                  </span>
                  <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                    {!version.releasedAt ? (
                      <Button
                        disabled={pending}
                        onClick={() =>
                          void run(
                            () => trpc.projects.releaseVersion.mutate({ versionId: version.id }),
                            t("versionReleased"),
                          )
                        }
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        {t("release")}
                      </Button>
                    ) : null}
                    <Button
                      disabled={pending}
                      onClick={() =>
                        void run(
                          () => trpc.projects.deleteVersion.mutate({ versionId: version.id }),
                          t("deleted"),
                        )
                      }
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {t("delete")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
