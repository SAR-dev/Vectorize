"use client";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@app/ui";
import {
  Bell,
  BookOpen,
  FolderKanban,
  Home,
  Monitor,
  Moon,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useTheme } from "./theme-provider";

export type PaletteProject = {
  id: string;
  key: string;
  name: string;
};

export function CommandPalette({
  open,
  onOpenChange,
  projects,
  isAdmin,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: PaletteProject[];
  isAdmin: boolean;
}) {
  const t = useTranslations("nav");
  const router = useRouter();
  const { setTheme } = useTheme();
  const [search, setSearch] = useState("");

  function go(path: string) {
    onOpenChange(false);
    router.push(path);
  }

  function chooseTheme(theme: "light" | "dark" | "system") {
    setTheme(theme);
    onOpenChange(false);
  }

  const navigation = [
    { href: "/", label: t("home"), icon: Home, keywords: "home g h" },
    { href: "/projects", label: t("projects"), icon: FolderKanban, keywords: "projects g p" },
    { href: "/spaces", label: t("spaces"), icon: BookOpen, keywords: "spaces docs g s" },
    { href: "/notifications", label: t("notifications"), icon: Bell, keywords: "inbox g n" },
    { href: "/search", label: t("search"), icon: Search, keywords: "search find" },
    {
      href: "/settings/profile",
      label: t("settings"),
      icon: Settings,
      keywords: "settings profile",
    },
  ];

  return (
    <CommandDialog onOpenChange={onOpenChange} open={open} title={t("commandTitle")}>
      <CommandInput
        onValueChange={setSearch}
        placeholder={t("commandPlaceholder")}
        value={search}
      />
      <CommandList>
        <CommandEmpty>{t("commandEmpty")}</CommandEmpty>

        {search.trim() ? (
          <>
            <CommandGroup heading={t("commandSearchGroup")}>
              <CommandItem
                onSelect={() => go(`/search?q=${encodeURIComponent(search.trim())}`)}
                value={`search ${search}`}
              >
                <Search aria-hidden="true" />
                <span className="truncate">{t("commandSearch", { query: search.trim() })}</span>
                <CommandShortcut>↵</CommandShortcut>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
          </>
        ) : null}

        <CommandGroup heading={t("commandNavigation")}>
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.href}
                onSelect={() => go(item.href)}
                value={`${item.label} ${item.keywords}`}
              >
                <Icon aria-hidden="true" />
                <span>{item.label}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        {projects.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading={t("commandProjects")}>
              {projects.slice(0, 50).map((project) => (
                <CommandItem
                  key={project.id}
                  onSelect={() => go(`/p/${project.key}/list`)}
                  value={`${project.key} ${project.name}`}
                >
                  <span
                    className="mono w-[10ch] shrink-0 truncate text-[length:var(--text-xs)] text-fg-subtle"
                    title={project.key}
                  >
                    {project.key}
                  </span>
                  <span className="truncate">{project.name}</span>
                </CommandItem>
              ))}
              <CommandItem onSelect={() => go("/projects")} value="all projects">
                <FolderKanban aria-hidden="true" />
                <span>{t("allProjects")}</span>
              </CommandItem>
            </CommandGroup>
          </>
        ) : null}

        <CommandSeparator />
        <CommandGroup heading={t("commandTheme")}>
          <CommandItem onSelect={() => chooseTheme("light")} value={`${t("themeLight")} light`}>
            <Sun aria-hidden="true" />
            <span>{t("themeLight")}</span>
          </CommandItem>
          <CommandItem onSelect={() => chooseTheme("dark")} value={`${t("themeDark")} dark`}>
            <Moon aria-hidden="true" />
            <span>{t("themeDark")}</span>
          </CommandItem>
          <CommandItem
            onSelect={() => chooseTheme("system")}
            value={`${t("themeSystem")} system auto`}
          >
            <Monitor aria-hidden="true" />
            <span>{t("themeSystem")}</span>
          </CommandItem>
        </CommandGroup>

        {isAdmin ? (
          <>
            <CommandSeparator />
            <CommandGroup heading={t("commandAdmin")}>
              <CommandItem onSelect={() => go("/admin/imports")} value="admin imports">
                <Shield aria-hidden="true" />
                <span>{t("admin")}</span>
              </CommandItem>
              <CommandItem onSelect={() => go("/dev/ui")} value="design system tokens">
                <Sparkles aria-hidden="true" />
                <span>{t("designSystem")}</span>
              </CommandItem>
            </CommandGroup>
          </>
        ) : null}
      </CommandList>

      <div className="flex items-center gap-[var(--space-4)] border-t border-line-subtle bg-subtle px-[var(--space-4)] py-[var(--space-2)] text-[length:var(--text-xs)] text-fg-subtle">
        <span className="flex items-center gap-[var(--space-2)]">
          <CommandShortcut>↑</CommandShortcut>
          <CommandShortcut>↓</CommandShortcut>
          {t("commandHintNavigate")}
        </span>
        <span className="flex items-center gap-[var(--space-2)]">
          <CommandShortcut>↵</CommandShortcut>
          {t("commandHintOpen")}
        </span>
        <span className="flex items-center gap-[var(--space-2)]">
          <CommandShortcut>esc</CommandShortcut>
          {t("commandHintClose")}
        </span>
      </div>
    </CommandDialog>
  );
}
