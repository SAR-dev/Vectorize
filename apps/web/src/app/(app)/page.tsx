import { ArrowRight, CheckCircle2, CircleDashed, Inbox } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("home");

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("subtitle")}</p>
        </div>
        <button className="btn btn--primary" disabled title={t("createIssue")} type="button">
          {t("createIssue")}
        </button>
      </div>

      <div className="grid">
        <section className="card card--wide">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <span className="badge badge--success">
                <CheckCircle2 className="nav-icon" aria-hidden="true" />
                {t("foundationOnline")}
              </span>
              <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
                {t("sprintOneTitle")}
              </h2>
              <p className="card-copy">{t("sprintOneCopy")}</p>
            </div>
            <Link className="btn" href="/dev/ui">
              {t("openDesignSystem")}
              <ArrowRight className="nav-icon" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="card">
          <span className="badge badge--accent">{t("next")}</span>
          <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
            {t("passwordlessTitle")}
          </h2>
          <p className="card-copy">{t("passwordlessCopy")}</p>
          <div className="row" style={{ marginTop: "var(--space-5)" }}>
            <Link className="btn btn--sm" href="/login">
              {t("viewSignIn")}
            </Link>
          </div>
        </section>

        <section className="card">
          <span className="badge">{t("contract")}</span>
          <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
            {t("contractTitle")}
          </h2>
          <p className="card-copy">{t("contractCopy")}</p>
          <div className="row" style={{ marginTop: "var(--space-5)" }}>
            <Link className="btn btn--sm" href="/dev/ui">
              {t("tokenGallery")}
            </Link>
          </div>
        </section>

        <section className="card card--wide">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 className="h2" style={{ margin: 0 }}>
              {t("myOpenIssues")}
            </h2>
            <span className="subtle">{t("assigned", { count: 0 })}</span>
          </div>
          <div className="empty" style={{ marginTop: "var(--space-5)" }}>
            <div className="empty-mark">
              <Inbox className="nav-icon" aria-hidden="true" />
            </div>
            <strong>{t("noIssuesTitle")}</strong>
            <p className="card-copy" style={{ maxWidth: 420, marginInline: "auto" }}>
              {t("noIssuesCopy")}
            </p>
          </div>
        </section>

        <section className="card card--third">
          <div className="row">
            <CircleDashed className="nav-icon" aria-hidden="true" />
            <span className="muted">{t("issueViews")}</span>
          </div>
          <p className="card-copy">{t("issueViewsCopy")}</p>
        </section>
        <section className="card card--third">
          <div className="row">
            <CircleDashed className="nav-icon" aria-hidden="true" />
            <span className="muted">{t("knowledge")}</span>
          </div>
          <p className="card-copy">{t("knowledgeCopy")}</p>
        </section>
        <section className="card card--third">
          <div className="row">
            <CircleDashed className="nav-icon" aria-hidden="true" />
            <span className="muted">{t("migration")}</span>
          </div>
          <p className="card-copy">{t("migrationCopy")}</p>
        </section>
      </div>
    </>
  );
}
