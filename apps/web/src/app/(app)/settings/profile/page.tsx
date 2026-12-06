import { getNotificationPreferences, listSessions } from "@app/core";
import { Badge, Button, Card, CardDescription, CardTitle, EmptyState, PageHeader } from "@app/ui";
import { Settings } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { ApiTokenSettings } from "./api-token-settings";
import { LocaleSelector } from "./locale-selector";
import { NotificationPreferences } from "./notification-preferences";
import { SessionList } from "./session-list";
import { TwoFactorSettings } from "./two-factor-settings";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  const t = await getTranslations("profile");
  const authT = await getTranslations("auth");
  const locale = await getLocale();
  const db = getDb();
  const auth = await getSessionAuth();

  if (!auth) {
    return (
      <>
        <PageHeader description={t("subtitle")} title={t("title")} />
        <EmptyState
          action={
            <Button asChild variant="primary">
              <Link href="/login">{authT("signIn")}</Link>
            </Button>
          }
          icon={<Settings aria-hidden="true" className="size-4 shrink-0" />}
          title={t("signInPrompt")}
        />
      </>
    );
  }

  const sessions = await listSessions(db, auth.user.id, auth.session.id);
  const notificationPreferences = await getNotificationPreferences(db, auth.user.id);
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <>
      <PageHeader
        actions={<Badge variant="accent">{t("signedInAs", { email: auth.user.email })}</Badge>}
        description={t("subtitle")}
        title={t("title")}
      />

      <div className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1">
        <Card className="col-span-full p-[var(--space-6)]">
          <CardTitle>{t("languageTitle")}</CardTitle>
          <CardDescription className="mb-[var(--space-4)]">{t("languageCopy")}</CardDescription>
          <LocaleSelector />
        </Card>

        <NotificationPreferences initial={notificationPreferences} />

        <TwoFactorSettings initialEnabled={auth.user.totpEnabledAt !== null} />

        <ApiTokenSettings />

        <Card className="col-span-full p-[var(--space-6)]">
          <div className="flex flex-wrap items-center gap-[var(--space-3)] justify-between">
            <div>
              <CardTitle>{t("sessionsTitle")}</CardTitle>
              <CardDescription className="mb-[var(--space-4)]">{t("sessionsCopy")}</CardDescription>
            </div>
          </div>
          <SessionList
            sessions={sessions.map((session) => ({
              id: session.id,
              current: session.current,
              userAgent: session.userAgent,
              ip: session.ip,
              lastSeenAt: formatter.format(session.lastSeenAt),
              createdAt: formatter.format(session.createdAt),
            }))}
          />
        </Card>
      </div>
    </>
  );
}
