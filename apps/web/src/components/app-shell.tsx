"use client";

import {
  Bell,
  BookOpen,
  FolderKanban,
  Home,
  Search,
  Settings,
  Shield,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

const primaryNav = [
  { href: "/", labelKey: "home", icon: Home },
  { href: "/projects", labelKey: "projects", icon: FolderKanban },
  { href: "/spaces", labelKey: "spaces", icon: BookOpen },
  { href: "/search", labelKey: "search", icon: Search },
  { href: "/notifications", labelKey: "notifications", icon: Bell },
] as const;

const secondaryNav = [
  { href: "/dev/ui", labelKey: "designSystem", icon: Sparkles },
  { href: "/admin/imports", labelKey: "admin", icon: Shield },
  { href: "/settings/profile", labelKey: "settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tAuth = useTranslations("auth");

  return (
    <div className="app">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Vectorize home">
          <span className="brand-mark" aria-hidden="true">
            V
          </span>
          <span>Vectorize</span>
        </Link>

        <div>
          <div className="nav-section">{t("workspace")}</div>
          <nav className="nav" aria-label={t("workspace")}>
            {primaryNav.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} label={t(item.labelKey)} />
            ))}
          </nav>
        </div>

        <div>
          <div className="nav-section">{t("system")}</div>
          <nav className="nav" aria-label={t("system")}>
            {secondaryNav.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} label={t(item.labelKey)} />
            ))}
          </nav>
        </div>

        <div className="sidebar-foot">
          <div>v0.1 foundation</div>
          <div>{t("workspace")} · EN / 日本語</div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <Link className="searchbox" href="/search">
            <Search className="nav-icon" aria-hidden="true" />
            <span>{t("searchPlaceholder")}</span>
            <span className="kbd">⌘K</span>
          </Link>
          <div className="topbar-actions">
            <Link className="btn btn--ghost btn--sm" href="/notifications">
              <Bell className="nav-icon" aria-hidden="true" />
              {t("notifications")}
            </Link>
            <Link className="btn btn--primary btn--sm" href="/login">
              {tAuth("signIn")}
            </Link>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}

function NavLink({
  item,
  pathname,
  label,
}: {
  item: { href: string; icon: typeof Home };
  pathname: string;
  label: string;
}) {
  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  const Icon = item.icon;

  return (
    <Link className="nav-item" href={item.href} aria-current={active ? "page" : undefined}>
      <Icon className="nav-icon" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
