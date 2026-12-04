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
  FileText,
  FolderKanban,
  Home,
  ListChecks,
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
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { useTheme } from "./theme-provider";

export type PaletteProject = {
  id: string;
  key: string;
  name: string;
};

type PaletteSearchResult = Awaited<ReturnType<typeof trpc.search.run.query>>["items"][number];

type RecentItem = {
  id: string;
  type: "issue" | "page";
  title: string;
  url: string;
  container: string | null;
};

const RECENT_KEY = "vectorize-recent";

function readRecent(): RecentItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(
      (item): item is RecentItem =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        "url" in item &&
        "title" in item &&
        "type" in item,
    );
  } catch {
    return [];
  }
}

function writeRecent(item: RecentItem): void {
  const next = [item, ...readRecent().filter((row) => row.id !== item.id)].slice(0, 8);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or a full quota must not block navigation.
  }
}

function resultHref(result: PaletteSearchResult): string | null {
  if (result.type === "issue" && result.projectKey) {
    return `/p/${result.projectKey}/list?issue=${result.id}`;
  }
  if (result.type === "page" && result.spaceKey) {
    return `/s/${result.spaceKey}/${result.id}`;
  }
  return null;
}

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
  const [results, setResults] = useState<PaletteSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [recent, setRecent] = useState<RecentItem[]>([]);

  useEffect(() => {
    if (open) {
      setRecent(readRecent());
    } else {
      setSearch("");
      setResults([]);
      setSearching(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !search.trim()) {
      setResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      void trpc.search.run
        .query({ query: search.trim(), limit: 8 })
        .then((response) => setResults(response.items))
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 150);

    return () => clearTimeout(timer);
  }, [open, search]);

  function openResult(result: PaletteSearchResult, href: string) {
    writeRecent({
      id: result.id,
      type: result.type,
      title: result.title,
      url: href,
      container: result.containerName,
    });
    go(href);
  }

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

        {search.trim() && results.length > 0 ? (
          <>
            <CommandGroup heading={t("commandResults")}>
              {results.map((result) => {
                const href = resultHref(result);
                if (!href) {
                  return null;
                }
                const Icon = result.type === "issue" ? ListChecks : FileText;
                return (
                  <CommandItem
                    key={`${result.type}-${result.id}`}
                    onSelect={() => openResult(result, href)}
                    value={`${result.title} ${result.containerName ?? ""} ${result.issueKey ?? ""}`}
                  >
                    <Icon aria-hidden="true" />
                    <span className="truncate">{result.title}</span>
                    <CommandShortcut>
                      {result.type === "issue" ? t("issue") : t("page")}
                    </CommandShortcut>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator />
          </>
        ) : null}

        {!search.trim() && recent.length > 0 ? (
          <>
            <CommandGroup heading={t("commandRecent")}>
              {recent.map((item) => {
                const Icon = item.type === "issue" ? ListChecks : FileText;
                return (
                  <CommandItem
                    key={item.id}
                    onSelect={() => go(item.url)}
                    value={`recent ${item.title} ${item.container ?? ""}`}
                  >
                    <Icon aria-hidden="true" />
                    <span className="truncate">{item.title}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator />
          </>
        ) : null}

        {search.trim() ? (
          <>
            <CommandGroup heading={t("commandSearchGroup")}>
              <CommandItem
                onSelect={() => go(`/search?q=${encodeURIComponent(search.trim())}`)}
                value={`search ${search}`}
              >
                <Search aria-hidden="true" />
                <span className="truncate">
                  {searching ? t("commandSearching") : t("commandSearch", { query: search.trim() })}
                </span>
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
                    className="project-key w-[10ch] shrink-0 truncate text-[length:var(--text-xs)] text-fg-subtle"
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
