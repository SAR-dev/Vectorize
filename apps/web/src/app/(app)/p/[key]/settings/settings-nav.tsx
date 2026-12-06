"use client";

import { cn } from "@app/ui";
import {
  KeyRound,
  ListPlus,
  ListTree,
  LockKeyhole,
  Shapes,
  SlidersHorizontal,
  UserCog,
  Users,
  UsersRound,
  Webhook,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

export function SettingsNav({ projectKey }: { projectKey: string }) {
  const t = useTranslations("issues");
  const nav = useTranslations("nav");
  const fields = useTranslations("fields");
  const members = useTranslations("members");
  const issueTypes = useTranslations("issueTypes");
  const customFields = useTranslations("customFields");
  const automation = useTranslations("automation");
  const permissions = useTranslations("permissions");
  const roles = useTranslations("roles");
  const securityLevels = useTranslations("securityLevels");
  const accessReview = useTranslations("accessReview");
  const webhooks = useTranslations("webhooks");
  const pathname = usePathname();
  const items = [
    {
      href: `/p/${projectKey}/settings`,
      label: nav("settings"),
      icon: SlidersHorizontal,
      exact: true,
    },
    { href: `/p/${projectKey}/settings/workflow`, label: t("workflowSettings"), icon: ListTree },
    {
      href: `/p/${projectKey}/settings/issue-types`,
      label: issueTypes("title"),
      icon: Shapes,
    },
    {
      href: `/p/${projectKey}/settings/custom-fields`,
      label: customFields("title"),
      icon: ListPlus,
    },
    { href: `/p/${projectKey}/settings/fields`, label: fields("title"), icon: SlidersHorizontal },
    { href: `/p/${projectKey}/settings/automation`, label: automation("title"), icon: Zap },
    {
      href: `/p/${projectKey}/settings/security`,
      label: securityLevels("title"),
      icon: LockKeyhole,
    },
    {
      href: `/p/${projectKey}/settings/permissions`,
      label: permissions("title"),
      icon: KeyRound,
    },
    { href: `/p/${projectKey}/settings/roles`, label: roles("title"), icon: UserCog },
    { href: `/p/${projectKey}/settings/access`, label: accessReview("title"), icon: UsersRound },
    { href: `/p/${projectKey}/settings/webhooks`, label: webhooks("title"), icon: Webhook },
    { href: `/p/${projectKey}/settings/members`, label: members("title"), icon: Users },
  ];

  return (
    <nav aria-label={nav("settings")} className="settings-nav">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cn("settings-nav-link", active && "settings-nav-link--active")}
            href={item.href}
            key={item.href}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
