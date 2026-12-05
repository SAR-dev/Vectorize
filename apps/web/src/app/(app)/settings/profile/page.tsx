import { getNotificationPreferences, listSessions } from "@app/core";
import { EmptyState, PageHeader } from "@app/ui";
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
            <Link className="btn btn--primary" href="/login">
              {authT("signIn")}
            </Link>
          }
          icon={<Settings aria-hidden="true" className="nav-icon" />}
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
        actions={
          <span className="badge badge--accent">{t("signedInAs", { email: auth.user.email })}</span>
        }
        description={t("subtitle")}
        title={t("title")}
      />

      <div className="grid">
        <section className="card card--wide">
          <h2 className="card-title">{t("languageTitle")}</h2>
          <p className="card-copy">{t("languageCopy")}</p>
          <LocaleSelector />
        </section>

        <NotificationPreferences initial={notificationPreferences} />

        <TwoFactorSettings initialEnabled={auth.user.totpEnabledAt !== null} />

        <ApiTokenSettings />

        <section className="card card--wide">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <h2 className="card-title">{t("sessionsTitle")}</h2>
              <p className="card-copy">{t("sessionsCopy")}</p>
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
        </section>
      </div>
    </>
  );
}
