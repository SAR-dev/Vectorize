"use client";

import { Button, cn, IconButton, Kbd, Tooltip, TooltipProvider } from "@app/ui";
import {
  Bell,
  BookOpen,
  FolderKanban,
  Home,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScrollText,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { projectInitial, projectMarkClass } from "@/lib/project-mark";
import { CommandPalette, type PaletteProject } from "./command-palette";
import { GlobalCreateIssueDialog } from "./global-create-issue-dialog";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";
import { type ShellUser, UserMenu } from "./user-menu";

const SIDEBAR_STORAGE_KEY = "vectorize-sidebar-collapsed";

const primaryNav = [
  { href: "/", labelKey: "home", icon: Home },
  { href: "/dashboards", labelKey: "dashboards", icon: LayoutDashboard },
  { href: "/projects", labelKey: "projects", icon: FolderKanban },
  { href: "/spaces", labelKey: "spaces", icon: BookOpen },
  { href: "/notifications", labelKey: "notifications", icon: Bell },
] as const;

export function AppShell({
  children,
  user,
  projects,
}: {
  children: React.ReactNode;
  user: ShellUser | null;
  projects: PaletteProject[];
}) {
  const t = useTranslations("nav");
  const auth = useTranslations("auth");
  const issues = useTranslations("issues");
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const isWide = useMediaQuery("(min-width: 1280px)");
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const lastG = useRef(0);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLButtonElement>(null);
  const mobileOpenRef = useRef(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1") {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage failures; the sidebar still works for this page view.
    }
  }, []);

  const closeMobile = useCallback(() => {
    const wasOpen = mobileOpenRef.current;
    setMobileOpen(false);
    if (wasOpen) {
      requestAnimationFrame(() => mobileMenuRef.current?.focus());
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;

      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage failures.
      }

      return next;
    });
  }, []);

  useEffect(() => {
    mobileOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  useEffect(() => {
    if (isDesktop) {
      setMobileOpen(false);
    }
  }, [isDesktop]);

  // Biome cannot see that `pathname` is the trigger; setters are stable.
  // biome-ignore lint/correctness/useExhaustiveDependencies: close overlays on navigation.
  useEffect(() => {
    if (mobileOpenRef.current) {
      closeMobile();
    }

    setPaletteOpen(false);
  }, [pathname, closeMobile]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.isComposing && mobileOpenRef.current) {
        closeMobile();
      }

      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((current) => !current);
        return;
      }

      if (typing || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "c") {
        event.preventDefault();
        setCreateOpen(true);
        return;
      }

      if (key === "?") {
        event.preventDefault();
        setPaletteOpen(true);
        return;
      }

      if (event.key === "[") {
        event.preventDefault();
        toggleCollapsed();
        return;
      }

      if (key === "g") {
        lastG.current = Date.now();
        return;
      }

      if (lastG.current > 0 && Date.now() - lastG.current < 900) {
        const destination = { h: "/", p: "/projects", s: "/spaces", n: "/notifications" }[key];

        if (destination) {
          event.preventDefault();
          router.push(destination);
        }

        lastG.current = 0;
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router, closeMobile, toggleCollapsed]);

  useEffect(() => {
    if (mobileOpen) {
      mobileCloseRef.current?.focus();
    }
  }, [mobileOpen]);

  const showLabels = mobileOpen || (isWide && !collapsed);
  const labelClass = mobileOpen ? "inline" : collapsed ? "hidden" : "hidden xl:inline";
  const navItemClass = cn(
    "relative [&[aria-current=page]]:shadow-[inset_2px_0_0_var(--accent)] flex min-h-[var(--control-md)] items-center gap-[var(--space-4)] rounded-md px-[var(--space-3)] py-[var(--space-2)]",
    "text-[length:var(--text-sm)] text-fg-muted transition-colors",
    "hover:bg-subtle hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
    mobileOpen
      ? "justify-start"
      : cn("justify-center xl:justify-start", collapsed && "xl:justify-center"),
  );

  function sectionLabel(pathnameValue: string, view: string | undefined): string {
    if (pathnameValue === "/") {
      return t("home");
    }

    const root = pathnameValue.split("/")[1] ?? "";
    const sections: Record<string, string> = {
      projects: t("projects"),
      dashboards: t("dashboards"),
      spaces: t("spaces"),
      s: t("spaces"),
      search: t("search"),
      notifications: t("notifications"),
      settings: t("settings"),
      admin: t("admin"),
      dev: t("designSystem"),
    };

    if (root === "p") {
      const views: Record<string, string> = {
        list: issues("list"),
        board: issues("board"),
        backlog: issues("backlog"),
        timeline: issues("timeline"),
        settings: t("settings"),
        trash: issues("trash"),
      };

      return view ? (views[view] ?? t("workspace")) : issues("summary");
    }

    return sections[root] ?? t("workspace");
  }

  const sidebarA11y = mobileOpen
    ? { role: "dialog" as const, "aria-modal": true, "aria-labelledby": "app-sidebar-label" }
    : { role: "complementary" as const, "aria-labelledby": "app-sidebar-label" };

  const projectMatch = pathname.match(/^\/p\/([^/]+)(?:\/([^/]+))?/);
  const projectKey = projectMatch?.[1] ? decodeURIComponent(projectMatch[1]) : null;
  const projectView = projectMatch?.[2];
  const activeProject = projectKey
    ? projects.find((project) => project.key.toLowerCase() === projectKey.toLowerCase())
    : null;

  return (
    <TooltipProvider>
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-[var(--space-4)] focus:top-[var(--space-4)] focus:z-[var(--z-toast)] focus:rounded-md focus:border focus:border-line focus:bg-surface focus:px-[var(--space-4)] focus:py-[var(--space-3)] focus:text-[length:var(--text-sm)] focus:text-fg"
        href="#main"
        inert={mobileOpen ? true : undefined}
      >
        {t("skipToContent")}
      </a>

      {mobileOpen ? (
        <button
          aria-label={t("closeMenu")}
          className="fixed inset-0 z-[calc(var(--z-overlay)-1)] cursor-default bg-[var(--overlay)] md:hidden"
          onClick={closeMobile}
          tabIndex={-1}
          type="button"
        />
      ) : null}

      <div
        className={cn(
          "min-h-screen md:grid md:grid-cols-[var(--sidebar-collapsed-w)_minmax(0,1fr)]",
          collapsed
            ? "xl:grid-cols-[var(--sidebar-collapsed-w)_minmax(0,1fr)]"
            : "xl:grid-cols-[var(--sidebar-w)_minmax(0,1fr)]",
        )}
      >
        <div
          aria-hidden={!isDesktop && !mobileOpen ? true : undefined}
          className={cn(
            "fixed inset-y-0 left-0 z-[var(--z-overlay)] flex h-screen w-[var(--sidebar-w)] flex-col gap-[var(--space-4)]",
            "border-r border-line-subtle bg-surface p-[var(--space-4)] transition-transform duration-[var(--motion-base)] ease-[var(--ease)]",
            "md:sticky md:top-0 md:bottom-auto md:z-auto md:h-screen md:w-[var(--sidebar-collapsed-w)] md:translate-x-0",
            collapsed ? "xl:w-[var(--sidebar-collapsed-w)]" : "xl:w-[var(--sidebar-w)]",
            mobileOpen ? "translate-x-0 shadow-[var(--shadow-lg)]" : "-translate-x-full",
          )}
          id="app-sidebar"
          inert={!isDesktop && !mobileOpen ? true : undefined}
          {...sidebarA11y}
        >
          <h2 className="sr-only" id="app-sidebar-label">
            {t("workspace")}
          </h2>
          <div className="flex items-center gap-[var(--space-2)]">
            <Link
              className={cn(
                "flex min-w-0 flex-1 items-center gap-[var(--space-3)] rounded-md px-[var(--space-2)] py-[var(--space-2)]",
                "font-[number:var(--weight-semibold)] tracking-[-0.01em] text-fg",
                mobileOpen ? "justify-start" : "justify-center xl:justify-start",
              )}
              href="/"
            >
              <Image
                alt=""
                className="size-[var(--space-7)] shrink-0 rounded-md"
                height={24}
                src="/vectorize-icon.svg"
                unoptimized
                width={24}
              />
              <span className={labelClass}>Vectorize</span>
            </Link>
            {mobileOpen ? (
              <IconButton
                className="md:hidden"
                label={t("closeMenu")}
                onClick={closeMobile}
                ref={mobileCloseRef}
                size="icon-sm"
                variant="ghost"
              >
                <X aria-hidden="true" />
              </IconButton>
            ) : null}
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-[var(--space-5)] overflow-y-auto">
            <nav aria-label={t("workspace")}>
              <div className={cn("mb-[var(--space-2)] px-[var(--space-3)]", labelClass)}>
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.08em] text-fg-subtle">
                  {t("workspace")}
                </span>
              </div>
              <div className="flex flex-col gap-[var(--space-1)]">
                {primaryNav.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  const link = (
                    <Link
                      aria-current={active ? "page" : undefined}
                      aria-label={t(item.labelKey)}
                      className={cn(
                        navItemClass,
                        active && "bg-accent-subtle font-[number:var(--weight-medium)] text-accent",
                      )}
                      href={item.href}
                      key={item.href}
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      <span className={labelClass}>{t(item.labelKey)}</span>
                    </Link>
                  );

                  return showLabels ? (
                    <div key={item.href}>{link}</div>
                  ) : (
                    <Tooltip key={item.href} label={t(item.labelKey)} side="right">
                      {link}
                    </Tooltip>
                  );
                })}
              </div>
            </nav>

            {projects.length > 0 ? (
              <nav
                aria-label={t("commandProjects")}
                className={cn(mobileOpen ? "block" : collapsed ? "hidden" : "hidden xl:block")}
              >
                <div className="mb-[var(--space-2)] flex items-center justify-between px-[var(--space-3)]">
                  <span className="text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.08em] text-fg-subtle">
                    {t("commandProjects")}
                  </span>
                  <Link
                    aria-label={t("projects")}
                    className="rounded-sm p-[var(--space-1)] text-fg-subtle hover:bg-subtle hover:text-fg"
                    href="/projects"
                  >
                    <FolderKanban aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
                <div className="flex flex-col gap-[var(--space-1)]">
                  {projects.slice(0, 6).map((project) => {
                    const active = pathname.startsWith(`/p/${project.key}`);
                    return (
                      <Link
                        aria-current={active ? "page" : undefined}
                        className="flex min-w-0 items-center gap-[var(--space-3)] rounded-md px-[var(--space-3)] py-[var(--space-2)] text-fg-muted transition-[background-color,color] hover:bg-subtle hover:text-fg [&[aria-current=page]]:bg-accent-subtle [&[aria-current=page]]:text-accent [&[aria-current=page]]:shadow-[inset_2px_0_0_var(--accent)]"
                        href={`/p/${project.key}`}
                        key={project.id}
                        title={`${project.key} · ${project.name}`}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "inline-grid size-[var(--space-8)] shrink-0 place-items-center rounded-lg bg-muted text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.02em] text-fg-muted size-[var(--space-6)] rounded-sm",
                            projectMarkClass(project.key),
                          )}
                        >
                          {projectInitial(project.name)}
                        </span>
                        <span className="grid min-w-0 gap-0 leading-[1.2]">
                          <span className="truncate text-[length:var(--text-sm)] font-[number:var(--weight-medium)]">
                            {project.name}
                          </span>
                          <span className="truncate font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] tracking-[0.04em] text-fg-subtle">
                            {project.key}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                  {projects.length > 6 ? (
                    <Link
                      className="px-[var(--space-3)] py-[var(--space-1)] text-[length:var(--text-xs)] text-fg-subtle hover:text-fg"
                      href="/projects"
                    >
                      {t("allProjects")}
                    </Link>
                  ) : null}
                </div>
              </nav>
            ) : null}

            {user?.isAdmin ? (
              <div>
                <div className={cn("mb-[var(--space-2)] px-[var(--space-3)]", labelClass)}>
                  <span className="text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.08em] text-fg-subtle">
                    {t("system")}
                  </span>
                </div>
                <div className="flex flex-col gap-[var(--space-1)]">
                  <NavItem
                    active={pathname.startsWith("/admin/imports")}
                    className={navItemClass}
                    href="/admin/imports"
                    icon={Shield}
                    label={t("admin")}
                    labelClass={labelClass}
                    showLabels={showLabels}
                  />
                  <NavItem
                    active={pathname.startsWith("/admin/users")}
                    className={navItemClass}
                    href="/admin/users"
                    icon={Users}
                    label={t("adminUsers")}
                    labelClass={labelClass}
                    showLabels={showLabels}
                  />
                  <NavItem
                    active={pathname.startsWith("/admin/groups")}
                    className={navItemClass}
                    href="/admin/groups"
                    icon={Users}
                    label={t("groups")}
                    labelClass={labelClass}
                    showLabels={showLabels}
                  />
                  <NavItem
                    active={pathname.startsWith("/admin/audit")}
                    className={navItemClass}
                    href="/admin/audit"
                    icon={ScrollText}
                    label={t("audit")}
                    labelClass={labelClass}
                    showLabels={showLabels}
                  />
                </div>
              </div>
            ) : null}
          </div>

          <div className="border-t border-line-subtle px-[var(--space-3)] pt-[var(--space-4)] text-[length:var(--text-xs)] text-fg-subtle">
            <span className={labelClass}>
              {t("version", { version: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.0.0" })}
            </span>
          </div>
        </div>

        <div className="min-w-0" inert={mobileOpen ? true : undefined}>
          <header
            className={cn(
              "sticky top-0 z-[var(--z-sticky)] flex h-[var(--topbar-h)] items-center justify-between gap-[var(--space-3)]",
              "border-b border-line-subtle bg-canvas/90 px-[var(--space-5)] backdrop-blur-md xl:px-[var(--space-7)]",
            )}
          >
            <div className="flex min-w-0 items-center gap-[var(--space-2)]">
              <IconButton
                aria-controls="app-sidebar"
                aria-expanded={mobileOpen}
                className="md:hidden"
                label={t("openMenu")}
                onClick={() => setMobileOpen(true)}
                ref={mobileMenuRef}
                variant="ghost"
              >
                <Menu aria-hidden="true" />
              </IconButton>
              <Tooltip label={collapsed ? t("expandSidebar") : t("collapseSidebar")} side="bottom">
                <IconButton
                  className="hidden md:inline-flex"
                  label={collapsed ? t("expandSidebar") : t("collapseSidebar")}
                  onClick={toggleCollapsed}
                  variant="ghost"
                >
                  {collapsed ? (
                    <PanelLeftOpen aria-hidden="true" />
                  ) : (
                    <PanelLeftClose aria-hidden="true" />
                  )}
                </IconButton>
              </Tooltip>

              <div className="flex min-w-0 items-center gap-[var(--space-2)]">
                {projectKey ? (
                  <>
                    <Link
                      className="font-[family-name:var(--font-mono)] shrink-0 text-[length:var(--text-xs)] text-fg-subtle hover:text-fg"
                      href={`/p/${projectKey}`}
                    >
                      {projectKey}
                    </Link>
                    <span className="hidden truncate text-[length:var(--text-sm)] font-[number:var(--weight-medium)] text-fg sm:inline">
                      {activeProject?.name ?? projectKey}
                    </span>
                    <span className="hidden text-fg-subtle sm:inline">/</span>
                    <span className="hidden shrink-0 text-[length:var(--text-sm)] text-fg-muted sm:inline">
                      {sectionLabel(pathname, projectView)}
                    </span>
                  </>
                ) : (
                  <span className="truncate text-[length:var(--text-sm)] font-[number:var(--weight-medium)] text-fg">
                    {sectionLabel(pathname, projectView)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-[var(--space-1)]">
              <Button onClick={() => setCreateOpen(true)} size="sm" variant="primary">
                <Plus aria-hidden="true" />
                <span className="hidden sm:inline">{issues("createIssue")}</span>
              </Button>
              <button
                className={cn(
                  "border border-line bg-surface transition-[border-color,box-shadow,color] hover:border-line hover:shadow-[0_0_0_1px_var(--border-subtle)] hidden h-[var(--control-md)] w-[min(340px,30vw)] items-center gap-[var(--space-3)] rounded-md px-[var(--space-4)]",
                  "text-[length:var(--text-sm)] text-fg-subtle hover:text-fg-muted sm:flex",
                )}
                onClick={() => setPaletteOpen(true)}
                type="button"
              >
                <Search aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{t("searchPlaceholder")}</span>
                <Kbd className="ml-auto">⌘K</Kbd>
              </button>
              <IconButton
                className="sm:hidden"
                label={t("search")}
                onClick={() => setPaletteOpen(true)}
                variant="ghost"
              >
                <Search aria-hidden="true" />
              </IconButton>
              <NotificationBell />
              <ThemeToggle />
              {user ? (
                <UserMenu user={user} />
              ) : (
                <Button asChild size="sm" variant="primary">
                  <Link href="/login">{auth("signIn")}</Link>
                </Button>
              )}
            </div>
          </header>

          <main className="page" id="main">
            {children}
          </main>
        </div>
      </div>

      <CommandPalette
        isAdmin={Boolean(user?.isAdmin)}
        onOpenChange={setPaletteOpen}
        open={paletteOpen}
        projects={projects}
      />

      <GlobalCreateIssueDialog
        activeProjectId={activeProject?.id ?? null}
        onOpenChange={setCreateOpen}
        open={createOpen}
        projects={projects}
      />
    </TooltipProvider>
  );
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);

    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

function NavItem({
  active,
  className,
  href,
  icon: Icon,
  label,
  labelClass,
  showLabels,
}: {
  active: boolean;
  className: string;
  href: string;
  icon: typeof Home;
  label: string;
  labelClass: string;
  showLabels: boolean;
}) {
  const link = (
    <Link
      aria-current={active ? "page" : undefined}
      aria-label={label}
      className={cn(
        className,
        active && "bg-accent-subtle font-[number:var(--weight-medium)] text-accent",
      )}
      href={href}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span className={labelClass}>{label}</span>
    </Link>
  );

  return showLabels ? (
    link
  ) : (
    <Tooltip label={label} side="right">
      {link}
    </Tooltip>
  );
}
