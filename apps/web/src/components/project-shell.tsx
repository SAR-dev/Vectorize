"use client";

import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  IconButton,
} from "@app/ui";
import {
  ChevronsUpDown,
  FolderKanban,
  GanttChartSquare,
  KanbanSquare,
  Layers,
  LayoutDashboard,
  List,
  ListChecks,
  Rocket,
  Settings,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const reports = useTranslations("reports");
  const releases = useTranslations("releases");
  const pathname = usePathname();
  const { isStarred, toggle } = useStarredProjects();
  const starred = isStarred(project.key);

  const items = [
    { href: `/p/${project.key}`, label: t("summary"), icon: LayoutDashboard, exact: true },
    { href: `/p/${project.key}/list`, label: t("list"), icon: List },
    { href: `/p/${project.key}/board`, label: t("board"), icon: KanbanSquare },
    { href: `/p/${project.key}/backlog`, label: t("backlog"), icon: Layers },
    { href: `/p/${project.key}/timeline`, label: t("timeline"), icon: GanttChartSquare },
    { href: `/p/${project.key}/reports`, label: reports("title"), icon: ListChecks },
    { href: `/p/${project.key}/releases`, label: releases("title"), icon: Rocket },
    { href: `/p/${project.key}/settings`, label: nav("settings"), icon: Settings },
    ...(canRestore ? [{ href: `/p/${project.key}/trash`, label: t("trash"), icon: Trash2 }] : []),
  ];

  return (
    <div className="grid grid-cols-[200px_minmax(0,1fr)] items-start gap-[var(--space-7)] max-[1024px]:grid-cols-1 max-[1024px]:gap-[var(--space-5)]">
      <aside
        aria-label={project.name}
        className="sticky top-[calc(var(--topbar-h)+var(--space-5))] flex min-w-0 flex-col gap-[var(--space-4)] border-r border-line-subtle pr-[var(--space-5)] max-[1024px]:static max-[1024px]:gap-[var(--space-3)] max-[1024px]:border-r-0 max-[1024px]:border-b max-[1024px]:border-line-subtle max-[1024px]:pb-[var(--space-4)]"
      >
        <div className="grid gap-[var(--space-3)] max-[1024px]:grid-cols-[minmax(0,1fr)_minmax(140px,220px)] max-[1024px]:items-center max-[760px]:grid-cols-1">
          <div className="flex min-w-0 items-center gap-[var(--space-1)]">
            <Link
              className="flex min-w-0 flex-1 items-center gap-[var(--space-3)] rounded-md p-[var(--space-2)] transition-colors hover:bg-subtle"
              href={`/p/${project.key}`}
            >
              <span
                aria-hidden="true"
                className="inline-grid size-[var(--space-8)] shrink-0 place-items-center rounded-lg bg-muted text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.02em] text-fg-muted size-[var(--space-6)] rounded-sm"
              >
                {project.name.charAt(0).toUpperCase()}
              </span>
              <span className="grid min-w-0 leading-[1.25] [&_strong]:truncate [&_strong]:text-[length:var(--text-sm)] [&_strong]:font-[number:var(--weight-semibold)]">
                <strong>{project.name}</strong>
                <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                  {project.key}
                </span>
              </span>
            </Link>
            <button
              aria-label={starred ? t("unstarProject") : t("starProject")}
              className={cn(
                "grid size-[var(--control-sm)] shrink-0 place-items-center rounded-sm border-0 bg-transparent text-fg-subtle hover:bg-subtle hover:text-fg",
                starred && "text-warning",
              )}
              onClick={() => toggle(project.key)}
              type="button"
            >
              <Star
                aria-hidden="true"
                className="size-4 shrink-0"
                fill={starred ? "currentColor" : "none"}
              />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton label={t("switchProject")} size="icon-sm" variant="ghost">
                  <ChevronsUpDown aria-hidden="true" />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>{t("switchProject")}</DropdownMenuLabel>
                {projects.map((item) => (
                  <DropdownMenuItem asChild key={item.id}>
                    <Link href={`/p/${item.key}`}>
                      <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                        {item.key}
                      </span>
                      <span className="truncate">{item.name}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {project.description ? (
            <p className="m-0 line-clamp-3 text-[length:var(--text-xs)] leading-[1.5] text-fg-subtle max-[1024px]:hidden">
              {project.description}
            </p>
          ) : null}
        </div>

        <nav
          aria-label={project.name}
          className="grid gap-0 max-[1024px]:flex max-[1024px]:gap-[var(--space-2)] max-[1024px]:overflow-x-auto max-[1024px]:pb-[var(--space-1)]"
        >
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[var(--row-height)] items-center gap-[var(--space-3)] rounded-md px-[var(--space-3)] text-[length:var(--text-sm)] font-[number:var(--weight-medium)] text-fg-muted transition-colors hover:bg-subtle hover:text-fg max-[1024px]:shrink-0 max-[1024px]:border max-[1024px]:border-line-subtle max-[1024px]:bg-surface",
                  active &&
                    "bg-accent-subtle text-accent shadow-[inset_2px_0_0_var(--accent)] max-[1024px]:shadow-none",
                )}
                href={item.href}
                key={item.href}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Link
          className="mt-auto flex items-center gap-[var(--space-3)] border-t border-line-subtle px-[var(--space-3)] pt-[var(--space-4)] text-[length:var(--text-xs)] text-fg-subtle hover:text-fg max-[1024px]:mt-0 max-[1024px]:border-t-0 max-[1024px]:pt-0"
          href="/projects"
        >
          <FolderKanban aria-hidden="true" className="size-4 shrink-0" />
          {nav("allProjects")}
        </Link>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
