"use client";

import { cn } from "@app/ui";
import {
  BookOpen,
  GanttChartSquare,
  KanbanSquare,
  Layers,
  LayoutDashboard,
  List,
  Settings,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useStarredProjects } from "@/lib/use-starred";

export type ShellProject = {
  id: string;
  key: string;
  name: string;
  description: string | null;
};

export function ProjectShell({
  children,
  project,
  projects,
  canRestore,
}: {
  children: React.ReactNode;
  project: ShellProject;
  projects: ShellProject[];
  canRestore: boolean;
}) {
  const t = useTranslations("issues");
  const nav = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();
  const { isStarred, toggle } = useStarredProjects();
  const starred = isStarred(project.key);

  const items = [
    { href: `/p/${project.key}`, label: t("summary"), icon: LayoutDashboard, exact: true },
    { href: `/p/${project.key}/list`, label: t("list"), icon: List },
    { href: `/p/${project.key}/board`, label: t("board"), icon: KanbanSquare },
    { href: `/p/${project.key}/backlog`, label: t("backlog"), icon: Layers },
    { href: `/p/${project.key}/timeline`, label: t("timeline"), icon: GanttChartSquare },
    { href: `/p/${project.key}/settings`, label: nav("settings"), icon: Settings },
    ...(canRestore ? [{ href: `/p/${project.key}/trash`, label: t("trash"), icon: Trash2 }] : []),
  ];

  return (
    <div className="project-layout">
      <aside aria-label={project.name} className="project-nav">
        <div className="project-nav-head">
          <div className="project-nav-brand-row">
            <Link className="project-nav-brand" href={`/p/${project.key}`}>
              <span aria-hidden="true" className="project-mark project-mark--compact">
                {project.name.charAt(0).toUpperCase()}
              </span>
              <span className="project-nav-brand-copy">
                <strong>{project.name}</strong>
                <span className="mono">{project.key}</span>
              </span>
            </Link>
            <button
              aria-label={starred ? t("unstarProject") : t("starProject")}
              className={cn("project-star", starred && "project-star--active")}
              onClick={() => toggle(project.key)}
              type="button"
            >
              <Star
                aria-hidden="true"
                className="nav-icon"
                fill={starred ? "currentColor" : "none"}
              />
            </button>
          </div>
          <label className="project-switcher">
            <span className="visually-hidden">{t("switchProject")}</span>
            <select
              aria-label={t("switchProject")}
              className="input"
              onChange={(event) => router.push(`/p/${event.target.value}`)}
              value={project.key}
            >
              {projects.map((item) => (
                <option key={item.id} value={item.key}>
                  {item.key} · {item.name}
                </option>
              ))}
            </select>
          </label>
          {project.description ? <p className="project-nav-copy">{project.description}</p> : null}
        </div>

        <nav aria-label={project.name} className="project-nav-links">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={cn("project-nav-link", active && "project-nav-link--active")}
                href={item.href}
                key={item.href}
              >
                <Icon aria-hidden="true" className="nav-icon" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Link className="project-nav-all" href="/projects">
          <BookOpen aria-hidden="true" className="nav-icon" />
          {nav("allProjects")}
        </Link>
      </aside>

      <div className="project-main">{children}</div>
    </div>
  );
}
