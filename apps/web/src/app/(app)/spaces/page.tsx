import { BookOpen } from "lucide-react";

export default function SpacesPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Spaces</h1>
          <p className="sub">Knowledge bases with hierarchical pages.</p>
        </div>
      </div>
      <div className="empty">
        <div className="empty-mark">
          <BookOpen className="nav-icon" aria-hidden="true" />
        </div>
        <strong>Spaces arrive in Sprint 5</strong>
        <p className="card-copy" style={{ maxWidth: 440, marginInline: "auto" }}>
          The page tree, editor, comments, and version history are specified in Part II §6.7–§6.8.
        </p>
      </div>
    </>
  );
}
