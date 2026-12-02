import { Shield } from "lucide-react";

export default function AdminImportsPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Imports</h1>
          <p className="sub">Jira Cloud and Confluence Cloud migration runs.</p>
        </div>
      </div>
      <div className="empty">
        <div className="empty-mark">
          <Shield className="nav-icon" aria-hidden="true" />
        </div>
        <strong>Importers arrive in Sprints 7–9</strong>
        <p className="card-copy" style={{ maxWidth: 480, marginInline: "auto" }}>
          The discovery, dry-run, idempotency, credential encryption, and resumable-run contracts
          are in Part III §7.
        </p>
      </div>
    </>
  );
}
