import { ArrowRight, BookOpen, CheckSquare, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Vectorize",
  description: "Calm, document-first issue tracking and knowledge base for small teams.",
};

export default async function LandingPage() {
  const auth = await getSessionAuth();

  if (auth) {
    redirect("/");
  }

  const t = await getTranslations("landing");

  return (
    <main className="landing">
      <header className="landing-nav">
        <Link className="landing-brand" href="/landing">
          <span className="brand-mark" aria-hidden="true">
            V
          </span>
          <span>Vectorize</span>
        </Link>
        <div className="row" style={{ gap: "var(--space-3)" }}>
          <a className="btn btn--ghost btn--sm" href="#features">
            {t("features")}
          </a>
          <Link className="btn btn--primary btn--sm" href="/login">
            {t("signIn")}
          </Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <span className="badge badge--accent">
            <Sparkles className="nav-icon" aria-hidden="true" />
            {t("badge")}
          </span>
          <h1 className="landing-title">{t("title")}</h1>
          <p className="landing-copy">{t("subtitle")}</p>
          <div className="row">
            <Link className="btn btn--primary" href="/login">
              {t("cta")}
              <ArrowRight className="nav-icon" aria-hidden="true" />
            </Link>
            <a className="btn" href="#features">
              {t("explore")}
            </a>
          </div>
          <ul className="landing-points">
            <li>{t("pointOne")}</li>
            <li>{t("pointTwo")}</li>
            <li>{t("pointThree")}</li>
          </ul>
        </div>

        <div aria-label={t("previewLabel")} className="landing-preview" role="img">
          <div className="landing-preview-bar">
            <span />
            <span />
            <span />
          </div>
          <div className="landing-preview-body">
            <div className="landing-preview-side">
              <span className="landing-preview-brand">V</span>
              <span className="landing-preview-nav is-active">Home</span>
              <span className="landing-preview-nav">Projects</span>
              <span className="landing-preview-nav">Spaces</span>
              <span className="landing-preview-nav">Search</span>
            </div>
            <div className="landing-preview-main">
              <span className="landing-preview-kicker">{t("previewKicker")}</span>
              <strong>{t("previewTitle")}</strong>
              <div className="landing-preview-row">
                <span className="landing-preview-dot" />
                <span>{t("previewIssueOne")}</span>
                <span className="badge badge--accent">{t("previewStatus")}</span>
              </div>
              <div className="landing-preview-row">
                <span className="landing-preview-dot" />
                <span>{t("previewIssueTwo")}</span>
                <span className="badge">{t("previewTodo")}</span>
              </div>
              <div className="landing-preview-page">
                <BookOpen className="nav-icon" aria-hidden="true" />
                <span>{t("previewPage")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features" id="features">
        <article className="landing-feature">
          <span className="landing-feature-icon">
            <CheckSquare className="nav-icon" aria-hidden="true" />
          </span>
          <h2 className="card-title">{t("issuesTitle")}</h2>
          <p className="card-copy">{t("issuesCopy")}</p>
        </article>
        <article className="landing-feature">
          <span className="landing-feature-icon">
            <BookOpen className="nav-icon" aria-hidden="true" />
          </span>
          <h2 className="card-title">{t("wikiTitle")}</h2>
          <p className="card-copy">{t("wikiCopy")}</p>
        </article>
        <article className="landing-feature">
          <span className="landing-feature-icon">
            <Search className="nav-icon" aria-hidden="true" />
          </span>
          <h2 className="card-title">{t("searchTitle")}</h2>
          <p className="card-copy">{t("searchCopy")}</p>
        </article>
      </section>

      <section className="landing-band">
        <div>
          <span className="badge">{t("japaneseBadge")}</span>
          <h2 className="h2">{t("japaneseTitle")}</h2>
          <p className="card-copy">{t("japaneseCopy")}</p>
        </div>
        <Link className="btn btn--primary" href="/login">
          {t("japaneseCta")}
          <ArrowRight className="nav-icon" aria-hidden="true" />
        </Link>
      </section>

      <footer className="landing-footer">
        <span>Vectorize</span>
        <span>{t("footer")}</span>
      </footer>
    </main>
  );
}
