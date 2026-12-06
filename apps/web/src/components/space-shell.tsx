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
    <div className="grid grid-cols-[200px_minmax(0,1fr)] items-start gap-[var(--space-7)] max-[1024px]:grid-cols-1 max-[1024px]:gap-[var(--space-5)]">
      <aside
        aria-label={space.name}
        data-testid="project-nav"
        className="sticky top-[calc(var(--topbar-h)+var(--space-5))] flex min-w-0 flex-col gap-[var(--space-4)] border-r border-line-subtle pr-[var(--space-5)] max-[1024px]:static max-[1024px]:gap-[var(--space-3)] max-[1024px]:border-r-0 max-[1024px]:border-b max-[1024px]:border-line-subtle max-[1024px]:pb-[var(--space-4)]"
      >
        <div className="grid gap-[var(--space-3)] max-[1024px]:grid-cols-[minmax(0,1fr)_minmax(140px,220px)] max-[1024px]:items-center max-[760px]:grid-cols-1">
          <div className="flex min-w-0 items-center gap-[var(--space-1)]">
            <Link
              className="flex min-w-0 flex-1 items-center gap-[var(--space-3)] rounded-md p-[var(--space-2)] transition-colors hover:bg-subtle"
              href={`/s/${space.key}`}
            >
              <span
                aria-hidden="true"
                className="inline-grid size-[var(--space-8)] shrink-0 place-items-center rounded-lg bg-muted text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.02em] text-fg-muted size-[var(--space-6)] rounded-sm"
              >
                {space.name.charAt(0).toUpperCase()}
              </span>
              <span className="grid min-w-0 leading-[1.25] [&_strong]:truncate [&_strong]:text-[length:var(--text-sm)] [&_strong]:font-[number:var(--weight-semibold)]">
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
          {space.description ? (
            <p className="m-0 line-clamp-3 text-[length:var(--text-xs)] leading-[1.5] text-fg-subtle max-[1024px]:hidden">
              {space.description}
            </p>
          ) : null}
        </div>

        <nav
          aria-label={space.name}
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
                key={`${item.href}-${item.label}`}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Link
          className="mt-auto flex items-center gap-[var(--space-3)] border-t border-line-subtle px-[var(--space-3)] pt-[var(--space-4)] text-[length:var(--text-xs)] text-fg-subtle hover:text-fg max-[1024px]:mt-0 max-[1024px]:border-t-0 max-[1024px]:pt-0"
          href="/spaces"
        >
          <BookOpen aria-hidden="true" className="size-4 shrink-0" />
          {spacesT("title")}
        </Link>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
