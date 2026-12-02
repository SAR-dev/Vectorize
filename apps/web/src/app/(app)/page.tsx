import { ArrowRight, CheckCircle2, CircleDashed, Inbox } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Home</h1>
          <p className="sub">
            Your work at a glance. This foundation page is wired to the real shell.
          </p>
        </div>
        <button
          className="btn btn--primary"
          type="button"
          disabled
          title="Issue creation arrives in Sprint 2"
        >
          Create issue
        </button>
      </div>

      <div className="grid">
        <section className="card card--wide">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <span className="badge badge--success">
                <CheckCircle2 className="nav-icon" aria-hidden="true" />
                Foundation online
              </span>
              <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
                Sprint 1 has a working base
              </h2>
              <p className="card-copy">
                The monorepo, typed configuration, database schema, permission primitives, app
                shell, and health endpoint are in place. Magic-link auth and project creation are
                next.
              </p>
            </div>
            <Link className="btn" href="/dev/ui">
              Open design system
              <ArrowRight className="nav-icon" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="card">
          <span className="badge badge--accent">Next</span>
          <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
            Passwordless sign-in
          </h2>
          <p className="card-copy">
            Token storage, scanner-safe confirmation, five-attempt codes, sessions, and Mailpit
            delivery are the next vertical slice.
          </p>
          <div className="row" style={{ marginTop: "var(--space-5)" }}>
            <Link className="btn btn--sm" href="/login">
              View sign-in screen
            </Link>
          </div>
        </section>

        <section className="card">
          <span className="badge">Contract</span>
          <h2 className="card-title" style={{ marginTop: "var(--space-4)" }}>
            Design and behavior stay linked
          </h2>
          <p className="card-copy">
            Tokens come from the canonical contract; the 17 page layouts and acceptance criteria
            stay in the plan.
          </p>
          <div className="row" style={{ marginTop: "var(--space-5)" }}>
            <Link className="btn btn--sm" href="/dev/ui">
              Token gallery
            </Link>
          </div>
        </section>

        <section className="card card--wide">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 className="h2" style={{ margin: 0 }}>
              My open issues
            </h2>
            <span className="subtle">0 assigned</span>
          </div>
          <div className="empty" style={{ marginTop: "var(--space-5)" }}>
            <div className="empty-mark">
              <Inbox className="nav-icon" aria-hidden="true" />
            </div>
            <strong>No issues yet</strong>
            <p className="card-copy" style={{ maxWidth: 420, marginInline: "auto" }}>
              The first project create flow and issue list arrive in the next Sprint 1 slices.
            </p>
          </div>
        </section>

        <section className="card card--third">
          <div className="row">
            <CircleDashed className="nav-icon" aria-hidden="true" />
            <span className="muted">Issue views</span>
          </div>
          <p className="card-copy">
            List, board, backlog, and timeline are planned in Sprints 2–3.
          </p>
        </section>
        <section className="card card--third">
          <div className="row">
            <CircleDashed className="nav-icon" aria-hidden="true" />
            <span className="muted">Knowledge</span>
          </div>
          <p className="card-copy">Spaces, page tree, and the editor arrive in Sprint 5.</p>
        </section>
        <section className="card card--third">
          <div className="row">
            <CircleDashed className="nav-icon" aria-hidden="true" />
            <span className="muted">Migration</span>
          </div>
          <p className="card-copy">Jira and Confluence importers follow in Sprints 7–9.</p>
        </section>
      </div>
    </>
  );
}
