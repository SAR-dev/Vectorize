import { Settings } from "lucide-react";

export default function ProfileSettingsPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Profile and preferences</h1>
          <p className="sub">Name, timezone, language, sessions, and notifications.</p>
        </div>
      </div>
      <div className="card card--wide">
        <div className="row" style={{ gap: "var(--space-5)" }}>
          <div className="empty-mark" style={{ margin: 0 }}>
            <Settings className="nav-icon" aria-hidden="true" />
          </div>
          <div>
            <strong>Profile wiring follows the auth session</strong>
            <p className="card-copy">
              Active sessions, “Sign out everywhere”, and the language selector are part of S1-06
              and S1-10.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
