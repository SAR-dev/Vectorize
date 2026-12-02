import { FolderKanban, Plus } from "lucide-react";
import Link from "next/link";

export default function ProjectsPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Projects</h1>
          <p className="sub">Issue projects, workflows, and members.</p>
        </div>
        <button
          className="btn btn--primary"
          type="button"
          disabled
          title="Create project arrives in S1-08"
        >
          <Plus className="nav-icon" aria-hidden="true" />
          New project
        </button>
      </div>

      <div className="list">
        <Link className="list-row" href="/projects">
          <div className="row">
            <span className="badge badge--accent">DEMO</span>
            <div>
              <strong>Demo project</strong>
              <div className="subtle">Seed data · 3 statuses · Everyone can edit</div>
            </div>
          </div>
          <span className="subtle">Local only</span>
        </Link>
      </div>

      <div className="empty" style={{ marginTop: "var(--space-7)" }}>
        <div className="empty-mark">
          <FolderKanban className="nav-icon" aria-hidden="true" />
        </div>
        <strong>Project creation is the next slice</strong>
        <p className="card-copy" style={{ maxWidth: 480, marginInline: "auto" }}>
          S1-08 adds the create dialog, reserved-key validation, default Simple workflow, and the
          project admin membership in one transaction.
        </p>
      </div>
    </>
  );
}
