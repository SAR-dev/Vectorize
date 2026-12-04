"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@app/ui";
import { LogOut, Settings, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

export type ShellUser = {
  id: string;
  name: string | null;
  email: string;
  isAdmin: boolean;
};

function initials(user: ShellUser): string {
  const name = user.name?.trim();

  if (name) {
    const parts = name.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
  }

  return user.email[0]?.toUpperCase() ?? "?";
}

export function UserMenu({ user }: { user: ShellUser }) {
  const t = useTranslations("nav");
  const profile = useTranslations("profile");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("vectorize-density");
      if (stored === "compact") {
        setDensity("compact");
        document.documentElement.dataset.density = "compact";
      }
    } catch {
      // Density is a preference only; ignore storage failures.
    }
  }, []);

  function changeDensity(next: "comfortable" | "compact") {
    setDensity(next);
    document.documentElement.dataset.density = next;
    try {
      window.localStorage.setItem("vectorize-density", next);
    } catch {
      // ignore
    }
  }

  async function signOut() {
    if (pending) {
      return;
    }

    setPending(true);

    try {
      await trpc.auth.logout.mutate();
      router.push("/login");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={`${t("account")} ${initials(user)}`}
          className="flex size-[var(--control-md)] items-center justify-center rounded-full border border-line bg-accent-subtle text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] text-accent transition-colors hover:border-line-strong hover:bg-accent-subtle-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
          type="button"
        >
          <span aria-hidden="true">{initials(user)}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(90vw,var(--sidebar-w))]">
        <DropdownMenuLabel className="normal-case tracking-normal">
          <span className="block truncate text-[length:var(--text-sm)] font-[number:var(--weight-medium)] text-fg">
            {user.name ?? user.email}
          </span>
          <span className="mt-[var(--space-1)] block truncate text-[length:var(--text-xs)] font-[number:var(--weight-regular)] text-fg-subtle">
            {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <Settings aria-hidden="true" />
            {t("settings")}
          </Link>
        </DropdownMenuItem>
        {user.isAdmin ? (
          <DropdownMenuItem asChild>
            <Link href="/admin/imports">
              <Shield aria-hidden="true" />
              {t("admin")}
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href="/dev/ui">
            <Sparkles aria-hidden="true" />
            {t("designSystem")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t("density")}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => changeDensity("comfortable")}>
          {density === "comfortable" ? "✓ " : ""}
          {t("comfortable")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => changeDensity("compact")}>
          {density === "compact" ? "✓ " : ""}
          {t("compact")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            event.preventDefault();
            void signOut();
          }}
        >
          <LogOut aria-hidden="true" />
          {profile("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
