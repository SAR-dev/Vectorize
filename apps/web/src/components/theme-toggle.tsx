"use client";

import { IconButton } from "@app/ui";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const t = useTranslations("nav");
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <IconButton label={t("toggleTheme")} onClick={toggleTheme} variant="ghost">
      {resolvedTheme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </IconButton>
  );
}
