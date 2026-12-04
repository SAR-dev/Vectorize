"use client";

import { cn } from "@app/ui";
import { BookOpen, Home, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export type ShellSpace = {
  id: string;
  key: string;
  name: string;
  description: string | null;
};

export function SpaceShell({
  children,
  space,
  spaces,
  canManage,
}: {
  children: React.ReactNode;
  space: ShellSpace;
  spaces: ShellSpace[];
  canManage: boolean;
}) {
  const t = useTranslations("issues");
  const spacesT = useTranslations("spaces");
  const router = useRouter();
  const pathname = usePathname();
  const items = [
    { href: `/s/${space.key}`, label: t("spaceNavHome"), icon: Home, exact: true },
    ...(canManage
      ? [{ href: `/s/${space.key}/settings`, label: spacesT("settings"), icon: Settings }]
      : []),
  ];

  return (
    <div className="project-layout">
      <aside aria-label={space.name} className="project-nav">
        <div className="project-nav-head">
          <Link className="project-nav-brand" href={`/s/${space.key}`}>
            <span aria-hidden="true" className="project-mark project-mark--compact">
              {space.name.charAt(0).toUpperCase()}
            </span>
            <span className="project-nav-brand-copy">
              <strong>{space.name}</strong>
              <span className="mono">{space.key}</span>
            </span>
          </Link>
          <label className="project-switcher">
            <span className="visually-hidden">{t("spaceSwitcher")}</span>
            <select
              aria-label={t("spaceSwitcher")}
              className="input"
              onChange={(event) => router.push(`/s/${event.target.value}`)}
              value={space.key}
            >
              {spaces.map((item) => (
                <option key={item.id} value={item.key}>
                  {item.key} · {item.name}
                </option>
              ))}
            </select>
          </label>
          {space.description ? <p className="project-nav-copy">{space.description}</p> : null}
        </div>

        <nav aria-label={space.name} className="project-nav-links">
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
                key={`${item.href}-${item.label}`}
              >
                <Icon aria-hidden="true" className="nav-icon" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Link className="project-nav-all" href="/spaces">
          <BookOpen aria-hidden="true" className="nav-icon" />
          {spacesT("title")}
        </Link>
      </aside>

      <div className="project-main">{children}</div>
    </div>
  );
}
