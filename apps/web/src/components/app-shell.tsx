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

const primaryNav = [
  { href: "/", label: "Home", icon: Home },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/spaces", label: "Spaces", icon: BookOpen },
  { href: "/search", label: "Search", icon: Search },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const secondaryNav = [
  { href: "/dev/ui", label: "Design system", icon: Sparkles },
  { href: "/admin/imports", label: "Admin", icon: Shield },
  { href: "/settings/profile", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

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
          <div className="nav-section">Workspace</div>
          <nav className="nav" aria-label="Workspace">
            {primaryNav.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </nav>
        </div>

        <div>
          <div className="nav-section">System</div>
          <nav className="nav" aria-label="System">
            {secondaryNav.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </nav>
        </div>

        <div className="sidebar-foot">
          <div>v0.1 foundation</div>
          <div>English · 日本語</div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <Link className="searchbox" href="/search">
            <Search className="nav-icon" aria-hidden="true" />
            <span>Search issues, pages, people</span>
            <span className="kbd">⌘K</span>
          </Link>
          <div className="topbar-actions">
            <Link className="btn btn--ghost btn--sm" href="/notifications">
              <Bell className="nav-icon" aria-hidden="true" />
              Notifications
            </Link>
            <Link className="btn btn--primary btn--sm" href="/login">
              Sign in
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
}: {
  item: { href: string; label: string; icon: typeof Home };
  pathname: string;
}) {
  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  const Icon = item.icon;

  return (
    <Link className="nav-item" href={item.href} aria-current={active ? "page" : undefined}>
      <Icon className="nav-icon" aria-hidden="true" />
      <span>{item.label}</span>
    </Link>
  );
}
