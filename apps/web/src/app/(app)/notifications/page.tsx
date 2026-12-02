import { Bell } from "lucide-react";

export default function NotificationsPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Notifications</h1>
          <p className="sub">Mentions, assignments, comments, and due-soon reminders.</p>
        </div>
      </div>
      <div className="empty">
        <div className="empty-mark">
          <Bell className="nav-icon" aria-hidden="true" />
        </div>
        <strong>Notifications arrive in Sprint 4</strong>
        <p className="card-copy" style={{ maxWidth: 440, marginInline: "auto" }}>
          Delivery, preferences, and the SSE live-update path are specified in Part II §6.11.
        </p>
      </div>
    </>
  );
}
