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
  Input,
  Select,
  Toast,
} from "@app/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Widget = {
  id: string;
  type: string;
  title: string;
  projectId: string | null;
  issues?: Array<{
    id: string;
    key: string;
    title: string;
    projectKey: string;
    status: string;
    statusCategory: string;
    updatedAt: string;
  }>;
  project?: { key: string; name: string; openIssues: number };
  sprint?: { name: string; state: string; total: number; done: number } | null;
};

const types = ["assigned", "recent", "project_open", "sprint"] as const;

export function DashboardWidgets({
  projects,
  widgets,
  locale,
}: {
  projects: Array<{
    id: string;
    key: string;
    name: string;
    openIssueCount: number;
    lastActivityAt: string;
  }>;
  widgets: Widget[];
  locale: string;
}) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const [type, setType] = useState<(typeof types)[number]>("assigned");
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const totalOpen = projects.reduce((sum, project) => sum + project.openIssueCount, 0);
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      await trpc.dashboard.create.mutate({
        type,
        title: title.trim() || t(`widget_${type}`),
        projectId: type === "project_open" || type === "sprint" ? projectId : null,
      });
      setTitle("");
      router.refresh();
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  async function remove(widgetId: string) {
    setPending(true);
    try {
      await trpc.dashboard.delete.mutate({ widgetId });
      router.refresh();
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {notice ? (
        <Toast role={notice.tone === "danger" ? "alert" : "status"} tone={notice.tone}>
          {notice.text}
        </Toast>
      ) : null}

      <div className="grid grid-cols-2 gap-[var(--space-4)] md:grid-cols-3">
        <Card>
          <CardContent>
            <div className="text-[length:var(--text-xl)] font-[number:var(--weight-semibold)]">
              {projects.length}
            </div>
            <div className="text-[length:var(--text-sm)] text-fg-muted">{t("projects")}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <div className="text-[length:var(--text-xl)] font-[number:var(--weight-semibold)]">
              {totalOpen}
            </div>
            <div className="text-[length:var(--text-sm)] text-fg-muted">{t("openIssues")}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <div className="text-[length:var(--text-xl)] font-[number:var(--weight-semibold)]">
              {widgets.length}
            </div>
            <div className="text-[length:var(--text-sm)] text-fg-muted">{t("widgets")}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("addWidget")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-wrap items-end gap-[var(--space-3)]" onSubmit={create}>
            <Field className="min-w-[12rem]">
              <FieldLabel htmlFor="widget-type">{t("type")}</FieldLabel>
              <Select
                id="widget-type"
                onChange={(event) => setType(event.target.value as (typeof types)[number])}
                value={type}
              >
                {types.map((entry) => (
                  <option key={entry} value={entry}>
                    {t(`widget_${entry}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field className="min-w-[14rem] flex-1">
              <FieldLabel htmlFor="widget-title">{t("widgetTitle")}</FieldLabel>
              <Input
                id="widget-title"
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t(`widget_${type}`)}
                value={title}
              />
            </Field>
            {type === "project_open" || type === "sprint" ? (
              <Field className="min-w-[14rem] flex-1">
                <FieldLabel htmlFor="widget-project">{t("project")}</FieldLabel>
                <Select
                  id="widget-project"
                  onChange={(event) => setProjectId(event.target.value)}
                  value={projectId}
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.key} · {project.name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            <Button disabled={pending} type="submit" variant="primary">
              {t("add")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {widgets.length === 0 ? (
        <Card>
          <CardContent>
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noWidgets")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-2">
          {widgets.map((widget) => (
            <Card key={widget.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-[var(--space-2)]">
                  <CardTitle>{widget.title}</CardTitle>
                  <Button
                    disabled={pending}
                    onClick={() => void remove(widget.id)}
                    size="sm"
                    type="button"
                    variant="danger-ghost"
                  >
                    {t("remove")}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-[var(--space-2)]">
                {widget.issues ? (
                  widget.issues.length === 0 ? (
                    <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">
                      {t("noIssues")}
                    </p>
                  ) : (
                    widget.issues.map((issue) => (
                      <Link
                        className="flex flex-wrap items-center gap-[var(--space-2)] text-[length:var(--text-sm)] hover:text-accent"
                        href={`/browse/${issue.key}`}
                        key={issue.id}
                      >
                        <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                          {issue.key}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{issue.title}</span>
                        <Badge variant={issue.statusCategory === "done" ? "done" : "todo"}>
                          {issue.status}
                        </Badge>
                      </Link>
                    ))
                  )
                ) : widget.project ? (
                  <Link
                    className="flex items-center justify-between gap-[var(--space-2)] text-[length:var(--text-sm)] hover:text-accent"
                    href={`/p/${widget.project.key}`}
                  >
                    <span>
                      {widget.project.key} · {widget.project.name}
                    </span>
                    <Badge variant="accent">
                      {t("openCount", { count: widget.project.openIssues })}
                    </Badge>
                  </Link>
                ) : widget.sprint ? (
                  <div className="flex flex-wrap items-center gap-[var(--space-2)] text-[length:var(--text-sm)]">
                    <span>{widget.sprint.name}</span>
                    <Badge variant="neutral">
                      {t("sprintProgress", {
                        done: widget.sprint.done,
                        total: widget.sprint.total,
                      })}
                    </Badge>
                  </div>
                ) : (
                  <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noData")}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("projects")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[length:var(--text-sm)]">
              <thead className="text-[length:var(--text-xs)] uppercase tracking-[0.04em] text-fg-subtle">
                <tr>
                  <th className="pb-[var(--space-2)]">{t("projects")}</th>
                  <th className="pb-[var(--space-2)]">{t("openIssues")}</th>
                  <th className="pb-[var(--space-2)]">{t("lastActivity")}</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr className="border-t border-line-subtle" key={project.id}>
                    <td className="py-[var(--space-2)]">
                      <Link className="hover:text-accent" href={`/p/${project.key}`}>
                        <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                          {project.key}
                        </span>{" "}
                        {project.name}
                      </Link>
                    </td>
                    <td className="py-[var(--space-2)] tabular-nums">{project.openIssueCount}</td>
                    <td className="py-[var(--space-2)] text-fg-muted">
                      {dateFormatter.format(new Date(project.lastActivityAt))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
