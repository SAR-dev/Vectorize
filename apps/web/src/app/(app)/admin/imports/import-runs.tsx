"use client";

import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type ImportRun = Awaited<ReturnType<typeof trpc.imports.list.query>>[number];

type RunStats = {
  totalPages?: number;
  spaces?: Array<{ key: string; pageCount: number }>;
  warnings?: string[];
  error?: string;
};

function badgeClass(status: string): string {
  if (status === "succeeded") return "badge badge--success";
  if (status === "failed" || status === "cancelled") return "badge badge--danger";
  if (status === "running") return "badge badge--warning";
  return "badge";
}

export function ImportRuns() {
  const [runs, setRuns] = useState<ImportRun[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRuns(await trpc.imports.list.query());
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load imports");
    } finally {
      setLoading(false);
    }
  }, []);

  async function cancel(runId: string) {
    setCancelling(runId);
    try {
      await trpc.imports.cancel.mutate({ runId });
      await load();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "Could not cancel the run");
    } finally {
      setCancelling(null);
    }
  }

  useEffect(() => {
    void load();
    const source = new EventSource("/api/events");
    source.addEventListener("import", () => {
      void load();
    });

    return () => {
      source.close();
    };
  }, [load]);

  if (loading) {
    return <p className="subtle">Loading import runs…</p>;
  }

  if (error) {
    return (
      <p className="notice notice--danger" role="alert">
        {error}
      </p>
    );
  }

  if (runs.length === 0) {
    return (
      <div className="empty">
        <strong>No import runs yet</strong>
        <p className="card-copy" style={{ maxWidth: 620, marginInline: "auto" }}>
          Start a Confluence dry run from the worker CLI. The run and its progress will appear here.
        </p>
        <pre className="card" style={{ marginTop: "var(--space-5)", textAlign: "left" }}>
          {`ATLASSIAN_EMAIL=... ATLASSIAN_TOKEN=... APP_SECRET=... \\
pnpm --filter @app/worker cli import:confluence \\
  --config import-confluence.json --dry-run`}
        </pre>
      </div>
    );
  }

  return (
    <div className="stack">
      {runs.map((run) => {
        const stats = run.stats as RunStats;
        return (
          <article className="card card--wide" key={run.id}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div className="row">
                <span className={badgeClass(run.status)}>{run.status}</span>
                <strong>{run.source.replaceAll("_", " ")}</strong>
                <span className="badge">{run.dryRun ? "dry run" : "commit"}</span>
              </div>
              <div className="row">
                {run.status === "running" || run.status === "queued" ? (
                  <button
                    className="btn btn--ghost btn--sm"
                    disabled={cancelling === run.id}
                    onClick={() => void cancel(run.id)}
                    type="button"
                  >
                    {cancelling === run.id ? "Cancelling…" : "Cancel"}
                  </button>
                ) : null}
                <span className="subtle">{new Date(run.createdAt).toLocaleString()}</span>
              </div>
            </div>

            <div className="row" style={{ marginTop: "var(--space-3)" }}>
              <span className="subtle">Run {run.id}</span>
              {typeof stats.totalPages === "number" ? (
                <span className="subtle">{stats.totalPages} source pages</span>
              ) : null}
              {stats.spaces ? (
                <span className="subtle">
                  {stats.spaces.map((space) => `${space.key} (${space.pageCount})`).join(", ")}
                </span>
              ) : null}
            </div>

            {stats.warnings?.length ? (
              <ul className="subtle" style={{ marginBottom: 0 }}>
                {stats.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}
            {stats.error ? <p className="notice notice--danger">{stats.error}</p> : null}
          </article>
        );
      })}
    </div>
  );
}
