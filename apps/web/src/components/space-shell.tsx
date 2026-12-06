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
import { BookOpen, ChevronsUpDown, Home, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
          <div className="project-nav-brand-row">
            <Link className="project-nav-brand" href={`/s/${space.key}`}>
              <span aria-hidden="true" className="project-mark project-mark--compact">
                {space.name.charAt(0).toUpperCase()}
              </span>
              <span className="project-nav-brand-copy">
                <strong>{space.name}</strong>
                <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                  {space.key}
                </span>
              </span>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton label={t("spaceSwitcher")} size="icon-sm" variant="ghost">
                  <ChevronsUpDown aria-hidden="true" />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>{t("spaceSwitcher")}</DropdownMenuLabel>
                {spaces.map((item) => (
                  <DropdownMenuItem asChild key={item.id}>
                    <Link href={`/s/${item.key}`}>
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
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Link className="project-nav-all" href="/spaces">
          <BookOpen aria-hidden="true" className="size-4 shrink-0" />
          {spacesT("title")}
        </Link>
      </aside>

      <div className="project-main">{children}</div>
    </div>
  );
}
