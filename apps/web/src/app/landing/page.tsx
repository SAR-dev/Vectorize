import {
  Badge,
  Button,
  Kbd,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@app/ui";
import {
  ArrowRight,
  BellOff,
  BookOpen,
  Check,
  CheckSquare,
  FileText,
  FolderTree,
  GitBranch,
  Keyboard,
  Languages,
  Search,
  Server,
  Shield,
  Sparkles,
  Terminal,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getSessionAuth } from "@/server/session";
import { LandingProductDemo } from "./landing-product-demo";
import "./landing.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Vectorize — calm issue tracking and wiki",
  description: "Issues, docs, and decisions in one quiet workspace for small teams.",
};

const repositoryUrl = "https://github.com/SAR-dev/Vectorize";
const migrationUrl = `${repositoryUrl}/blob/main/docs/deploy/confluence-migration.md`;
const dockerUrl = `${repositoryUrl}/blob/main/docs/deploy/docker.md`;
const quickStart = `git clone ${repositoryUrl}.git
cd Vectorize
cp .env.example .env
pnpm app:url http://localhost:3000
pnpm install && pnpm db:migrate && pnpm dev`;

const compareRows = [
  ["whyOneStack", "whyOneUs", "whyOneResult"],
  ["whyTwoStack", "whyTwoUs", "whyTwoResult"],
  ["whyThreeStack", "whyThreeUs", "whyThreeResult"],
  ["whyFourStack", "whyFourUs", "whyFourResult"],
  ["whyFiveStack", "whyFiveUs", "whyFiveResult"],
] as const;

const howSteps = [
  ["howOneTitle", "howOneCopy"],
  ["howTwoTitle", "howTwoCopy"],
  ["howThreeTitle", "howThreeCopy"],
] as const;

const faqs = [
  ["faqOneQ", "faqOneA"],
  ["faqTwoQ", "faqTwoA"],
  ["faqThreeQ", "faqThreeA"],
  ["faqFourQ", "faqFourA"],
  ["faqFiveQ", "faqFiveA"],
  ["faqSixQ", "faqSixA"],
] as const;

export default async function LandingPage() {
  const auth = await getSessionAuth();

  if (auth) {
    redirect("/");
  }

  const t = await getTranslations("landing");
  const version = process.env.NEXT_PUBLIC_APP_VERSION ?? "0.0.0";

  return (
    <main className="landing" id="main">
      <a className="landing-skip" href="#product">
        {t("skipToProduct")}
      </a>

      <header className="landing-nav">
        <Link className="landing-brand" href="/landing">
          <Image
            alt=""
            className="block size-[var(--space-7)] shrink-0 rounded-md object-contain"
            height={24}
            src="/vectorize-icon.svg"
            unoptimized
            width={24}
          />
          <span>Vectorize</span>
        </Link>
        <nav aria-label={t("navLabel")} className="landing-nav-links">
          <a className="landing-nav-link" href="#product">
            {t("productNav")}
          </a>
          <a className="landing-nav-link" href="#why">
            {t("whyNav")}
          </a>
          <a className="landing-nav-link" href="#how">
            {t("howNav")}
          </a>
          <a className="landing-nav-link" href="#japanese">
            {t("japaneseNav")}
          </a>
          <a className="landing-nav-link" href="#migration">
            {t("migrationNav")}
          </a>
        </nav>
        <Button asChild size="sm" variant="primary">
          <Link href="/login">{t("signIn")}</Link>
        </Button>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <Badge variant="accent">
            <Sparkles aria-hidden="true" />
            {t("badge")}
          </Badge>
          <h1 className="landing-title">{t("title")}</h1>
          <p className="landing-copy">{t("subtitle")}</p>
          <div className="landing-cta-row">
            <Button asChild variant="primary">
              <Link href="/login">
                {t("cta")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <a href={repositoryUrl} rel="noreferrer" target="_blank">
                <GitBranch aria-hidden="true" />
                {t("githubCta")}
              </a>
            </Button>
          </div>
          <ul className="landing-proof" aria-label={t("meta")}>
            <li>
              <Check aria-hidden="true" className="text-accent size-4 shrink-0" />
              {t("proofOne")}
            </li>
            <li>
              <Server aria-hidden="true" className="text-accent size-4 shrink-0" />
              {t("proofTwo")}
            </li>
            <li>
              <Shield className="size-4 shrink-0" aria-hidden="true" />
              {t("proofThree")}
            </li>
          </ul>
          <p className="landing-meta">{t("meta")}</p>
        </div>

        <div aria-label={t("previewLabel")} className="landing-stage" role="img">
          <div className="landing-stage-window">
            <div className="landing-stage-chrome">
              <span aria-hidden="true" className="landing-stage-dots">
                <span />
                <span />
                <span />
              </span>
              <div className="landing-stage-search">
                <Search aria-hidden="true" className="text-fg-subtle size-4 shrink-0" />
                <span>{t("stageSearch")}</span>
                <Kbd>⌘K</Kbd>
              </div>
            </div>

            <div className="landing-stage-board">
              <div className="landing-stage-head">
                <span>{t("stageSprint")}</span>
                <span className="landing-stage-head-meta">{t("previewKicker")}</span>
              </div>
              <div className="landing-stage-columns">
                <div className="landing-stage-column">
                  <span className="landing-stage-column-label">
                    <span className="landing-stage-dot landing-stage-dot--todo" />
                    {t("previewTodo")}
                  </span>
                  <div className="landing-stage-item">
                    <span className="landing-stage-item-key">DEMO-131</span>
                    <span className="landing-stage-item-title">{t("demoIssueThree")}</span>
                    <span className="landing-stage-line" />
                    <span className="landing-stage-line landing-stage-line--short" />
                  </div>
                </div>
                <div className="landing-stage-column">
                  <span className="landing-stage-column-label">
                    <span className="landing-stage-dot landing-stage-dot--progress" />
                    {t("previewStatus")}
                  </span>
                  <div className="landing-stage-item">
                    <span className="landing-stage-item-key">DEMO-128</span>
                    <span className="landing-stage-item-title">{t("previewIssueOne")}</span>
                    <span className="landing-stage-line" />
                    <span className="landing-stage-line landing-stage-line--short" />
                  </div>
                </div>
                <div className="landing-stage-column">
                  <span className="landing-stage-column-label">
                    <span className="landing-stage-dot landing-stage-dot--done" />
                    {t("demoDone")}
                  </span>
                  <div className="landing-stage-item">
                    <span className="landing-stage-item-key">DEMO-124</span>
                    <span className="landing-stage-item-title">{t("previewIssueTwo")}</span>
                    <span className="landing-stage-line" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="landing-stage-lower">
            <div className="landing-stage-card landing-stage-page">
              <span className="landing-stage-crumb">{t("stagePage")}</span>
              <strong>{t("previewPage")}</strong>
              <p>{t("docsSampleBody")}</p>
              <div className="landing-stage-toolbar" aria-hidden="true">
                <span>B</span>
                <span>I</span>
                <span>H2</span>
                <span>•</span>
                <span>1.</span>
                <span>Link</span>
              </div>
            </div>

            <div className="landing-stage-card landing-stage-issue">
              <div className="landing-stage-issue-head">
                <span className="landing-stage-item-key">DEMO-128</span>
                <Badge variant="in-progress">{t("previewStatus")}</Badge>
              </div>
              <strong>{t("previewIssueOne")}</strong>
              <div className="landing-stage-meta">
                <span className="landing-stage-avatar">A</span>
                <span>{t("stageAssignee")}</span>
                <span className="landing-stage-label">{t("stageLabel")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label={t("statsLabel")} className="landing-stats">
        <div className="landing-stat">
          <strong>{t("statTeams")}</strong>
          <span>{t("statTeamsLabel")}</span>
        </div>
        <div className="landing-stat">
          <strong>{t("statViews")}</strong>
          <span>{t("statViewsLabel")}</span>
        </div>
        <div className="landing-stat">
          <strong>{t("statLanguages")}</strong>
          <span>{t("statLanguagesLabel")}</span>
        </div>
        <div className="landing-stat">
          <strong>{t("statDeploy")}</strong>
          <span>{t("statDeployLabel")}</span>
        </div>
      </section>

      <section className="landing-section landing-section--why" id="why">
        <div className="landing-section-head">
          <span className="landing-kicker">{t("whyEyebrow")}</span>
          <h2 className="landing-h2">{t("whyTitle")}</h2>
          <p className="landing-copy">{t("whyCopy")}</p>
        </div>
        <div className="landing-compare-wrap">
          <Table className="landing-compare">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{t("whyStack")}</TableHead>
                <TableHead scope="col">{t("whyUs")}</TableHead>
                <TableHead scope="col">{t("whyResult")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {compareRows.map(([stack, us, result]) => (
                <TableRow key={stack}>
                  <TableCell>{t(stack)}</TableCell>
                  <TableCell className="landing-compare-us">{t(us)}</TableCell>
                  <TableCell>{t(result)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="landing-section" id="product">
        <div className="landing-section-head">
          <span className="landing-kicker">{t("productEyebrow")}</span>
          <h2 className="landing-h2">{t("productTitle")}</h2>
          <p className="landing-copy">{t("productCopy")}</p>
        </div>
        <LandingProductDemo />
      </section>

      <section className="landing-section" id="how">
        <div className="landing-section-head">
          <span className="landing-kicker">{t("howEyebrow")}</span>
          <h2 className="landing-h2">{t("howTitle")}</h2>
          <p className="landing-copy">{t("howCopy")}</p>
        </div>
        <ol className="landing-how">
          {howSteps.map(([title, copy], index) => (
            <li className="landing-how-step" key={title}>
              <span className="landing-how-number">{index + 1}</span>
              <h3>{t(title)}</h3>
              <p>{t(copy)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section" id="japanese">
        <div className="landing-split">
          <div className="landing-docs-visual">
            <div className="landing-doc-tree">
              <span className="landing-doc-tree-title">DOCS</span>
              <span className="landing-doc-tree-row">
                <FolderTree className="size-4 shrink-0" aria-hidden="true" />
                Documentation
              </span>
              <span className="landing-doc-tree-row is-active">
                <FileText aria-hidden="true" className="text-accent size-4 shrink-0" />
                {t("previewPage")}
              </span>
              <span className="landing-doc-tree-row">
                <FileText aria-hidden="true" className="text-accent size-4 shrink-0" />
                {t("docsSecondPage")}
              </span>
              <span className="landing-doc-tree-row">
                <FileText aria-hidden="true" className="text-accent size-4 shrink-0" />
                {t("docsThirdPage")}
              </span>
            </div>
            <div className="landing-doc-page">
              <span className="landing-doc-crumb">Documentation / {t("previewPage")}</span>
              <h3>{t("previewPage")}</h3>
              <p>{t("docsSampleBody")}</p>
              <div className="landing-doc-toolbar" aria-hidden="true">
                <span>B</span>
                <span>I</span>
                <span>H2</span>
                <span>•</span>
                <span>「引用」</span>
              </div>
            </div>
          </div>

          <div className="landing-copy-block">
            <span className="landing-kicker">{t("docsEyebrow")}</span>
            <h2 className="landing-h2">{t("docsTitle")}</h2>
            <p className="landing-copy">{t("docsCopy")}</p>
            <ul className="landing-check-list">
              <li>
                <BookOpen aria-hidden="true" className="text-accent size-4 shrink-0" />
                {t("docsPointOne")}
              </li>
              <li>
                <FileText aria-hidden="true" className="text-accent size-4 shrink-0" />
                {t("docsPointTwo")}
              </li>
              <li>
                <Languages className="size-4 shrink-0" aria-hidden="true" />
                {t("docsPointThree")}
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-split landing-split--reverse">
          <div className="landing-copy-block">
            <span className="landing-kicker">{t("searchEyebrow")}</span>
            <h2 className="landing-h2">{t("searchTitle")}</h2>
            <p className="landing-copy">{t("searchCopy")}</p>
          </div>

          <div className="landing-search-card">
            <div className="landing-search-field">
              <Search aria-hidden="true" className="text-fg-subtle size-4 shrink-0" />
              <span>
                <mark className="landing-search-term">{t("searchPlaceholder")}</mark>
              </span>
              <Kbd>⌘K</Kbd>
            </div>
            <div className="landing-search-results">
              <div className="landing-search-result">
                <Badge variant="accent">{t("searchResultIssue")}</Badge>
                <strong>{t("searchResultOne")}</strong>
              </div>
              <div className="landing-search-result">
                <Badge>{t("searchResultPage")}</Badge>
                <strong>{t("searchResultTwo")}</strong>
              </div>
            </div>
            <p className="landing-search-hint">{t("searchHint")}</p>
          </div>
        </div>
      </section>

      <section className="landing-section" id="migration">
        <div className="landing-migration">
          <div className="landing-copy-block">
            <span className="landing-kicker">{t("migrationEyebrow")}</span>
            <h2 className="landing-h2">{t("migrationTitle")}</h2>
            <p className="landing-copy">{t("migrationCopy")}</p>
            <Button asChild size="sm" variant="secondary">
              <a href={migrationUrl} rel="noreferrer" target="_blank">
                {t("migrationCta")}
                <ArrowRight aria-hidden="true" />
              </a>
            </Button>
          </div>
          <ol className="landing-steps">
            <li className="landing-step">
              <span className="landing-step-number">1</span>
              <span>
                <strong>{t("migrationStepOne")}</strong>
                <span className="landing-step-copy">{t("migrationStepOneCopy")}</span>
              </span>
            </li>
            <li className="landing-step">
              <span className="landing-step-number">2</span>
              <span>
                <strong>{t("migrationStepTwo")}</strong>
                <span className="landing-step-copy">{t("migrationStepTwoCopy")}</span>
              </span>
            </li>
            <li className="landing-step">
              <span className="landing-step-number">3</span>
              <span>
                <strong>{t("migrationStepThree")}</strong>
                <span className="landing-step-copy">{t("migrationStepThreeCopy")}</span>
              </span>
            </li>
          </ol>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section-head">
          <span className="landing-kicker">{t("principlesEyebrow")}</span>
          <h2 className="landing-h2">{t("principlesTitle")}</h2>
        </div>
        <div className="landing-principles">
          <article className="landing-principle">
            <Keyboard className="size-4 shrink-0 landing-principle-icon" aria-hidden="true" />
            <h3>{t("principleKeyboardTitle")}</h3>
            <p>{t("principleKeyboardCopy")}</p>
          </article>
          <article className="landing-principle">
            <Shield className="size-4 shrink-0 landing-principle-icon" aria-hidden="true" />
            <h3>{t("principlePermissionsTitle")}</h3>
            <p>{t("principlePermissionsCopy")}</p>
          </article>
          <article className="landing-principle">
            <BellOff className="size-4 shrink-0 landing-principle-icon" aria-hidden="true" />
            <h3>{t("principleNoiseTitle")}</h3>
            <p>{t("principleNoiseCopy")}</p>
          </article>
          <article className="landing-principle">
            <Languages className="size-4 shrink-0 landing-principle-icon" aria-hidden="true" />
            <h3>{t("principleBilingualTitle")}</h3>
            <p>{t("principleBilingualCopy")}</p>
          </article>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-oss">
          <div className="landing-copy-block">
            <span className="landing-kicker">{t("ossEyebrow")}</span>
            <h2 className="landing-h2">{t("ossTitle")}</h2>
            <p className="landing-copy">{t("ossCopy")}</p>
            <ul className="landing-check-list">
              <li>
                <Check aria-hidden="true" className="text-accent size-4 shrink-0" />
                {t("ossPointOne")}
              </li>
              <li>
                <Server aria-hidden="true" className="text-accent size-4 shrink-0" />
                {t("ossPointTwo")}
              </li>
              <li>
                <Shield className="size-4 shrink-0" aria-hidden="true" />
                {t("ossPointThree")}
              </li>
              <li>
                <BellOff className="size-4 shrink-0" aria-hidden="true" />
                {t("ossPointFour")}
              </li>
            </ul>
            <Button asChild size="sm" variant="secondary">
              <a href={dockerUrl} rel="noreferrer" target="_blank">
                {t("ossCta")}
                <ArrowRight aria-hidden="true" />
              </a>
            </Button>
          </div>
          <div className="landing-terminal">
            <div className="landing-terminal-head">
              <Terminal className="size-4 shrink-0" aria-hidden="true" />
              <span>{t("ossCodeLabel")}</span>
            </div>
            <pre>
              <code>{quickStart}</code>
            </pre>
          </div>
        </div>
      </section>

      <section className="landing-section" id="faq">
        <div className="landing-section-head">
          <span className="landing-kicker">{t("faqEyebrow")}</span>
          <h2 className="landing-h2">{t("faqTitle")}</h2>
        </div>
        <div className="landing-faq">
          {faqs.map(([question, answer]) => (
            <details className="landing-faq-item" key={question}>
              <summary>{t(question)}</summary>
              <p>{t(answer)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="landing-final">
        <div className="landing-final-card">
          <CheckSquare className="size-4 shrink-0 landing-final-icon" aria-hidden="true" />
          <h2>{t("finalTitle")}</h2>
          <p>{t("finalCopy")}</p>
          <div className="landing-cta-row">
            <Button asChild variant="primary">
              <Link href="/login">
                {t("cta")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <a href={repositoryUrl} rel="noreferrer" target="_blank">
                <GitBranch aria-hidden="true" />
                {t("finalGithub")}
              </a>
            </Button>
            <Button asChild variant="ghost">
              <a href={dockerUrl} rel="noreferrer" target="_blank">
                {t("finalDocs")}
              </a>
            </Button>
          </div>
          <span className="landing-final-note">{t("finalNote")}</span>
        </div>
      </section>

      <footer className="landing-footer">
        <div>
          <span className="landing-footer-brand">Vectorize</span>
          <span className="landing-footer-tagline">{t("footer")}</span>
        </div>
        <nav aria-label={t("footerNavLabel")} className="landing-footer-links">
          <a href="#product">{t("footerProduct")}</a>
          <a href="#japanese">{t("footerJapanese")}</a>
          <a href="#migration">{t("footerMigration")}</a>
          <a href={repositoryUrl} rel="noreferrer" target="_blank">
            {t("footerSource")}
          </a>
        </nav>
        <span className="landing-footer-version">{t("footerVersion", { version })}</span>
      </footer>
    </main>
  );
}
