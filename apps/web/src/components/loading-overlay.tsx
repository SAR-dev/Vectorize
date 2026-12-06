import { cn } from "@app/ui";
import "./loading-overlay.css";

export function LoadingOverlay({ label, className }: { label: string; className?: string }) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={cn("loading-overlay", className)}
      role="status"
    >
      <span className="visually-hidden">{label}</span>
      <div aria-hidden="true" className="loading-overlay-panel">
        <span className="loading-skeleton loading-skeleton--title" />
        <span className="loading-skeleton" />
        <span className="loading-skeleton loading-skeleton--short" />
      </div>
    </div>
  );
}

export function LoadingPage({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="loading-page" role="status">
      <span className="visually-hidden">{label}</span>
      <div aria-hidden="true" className="loading-page-head">
        <span className="loading-skeleton loading-skeleton--eyebrow" />
        <span className="loading-skeleton loading-skeleton--heading" />
      </div>
      <div aria-hidden="true" className="loading-page-grid">
        <div className="loading-card">
          <span className="loading-skeleton loading-skeleton--title" />
          <span className="loading-skeleton" />
          <span className="loading-skeleton loading-skeleton--short" />
        </div>
        <div className="loading-card">
          <span className="loading-skeleton loading-skeleton--title" />
          <span className="loading-skeleton" />
          <span className="loading-skeleton" />
          <span className="loading-skeleton loading-skeleton--short" />
        </div>
      </div>
    </div>
  );
}
