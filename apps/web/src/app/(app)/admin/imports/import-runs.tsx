"use client";

import { EmptyState } from "@app/ui";
import { FileDown } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { LoadingOverlay } from "@/components/loading-overlay";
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

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function ImportRuns() {
  const [runs, setRuns] = useState<ImportRun[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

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

  async function downloadReport(runId: string, format: "csv" | "json") {
    setDownloading(`${runId}:${format}`);
    try {
      const report = await trpc.imports.report.query({ runId });
      const base = `import-${report.run.source}-${report.run.id}`;
      let body: string;
      let type: string;

      if (format === "json") {
        body = JSON.stringify(report, null, 2);
        type = "application/json";
      } else {
        const header = [
          "run_id",
          "source",
          "status",
          "dry_run",
          "generated_at",
          "kind",
          "external_id",
          "internal_id",
          "outcome",
          "message",
        ];
        const rows = report.items.map((item) =>
          [
            report.run.id,
            report.run.source,
            report.run.status,
            report.run.dryRun,
            report.generatedAt,
            item.kind,
            item.externalId,
            item.internalId,
            item.outcome,
            item.message,
          ]
            .map(csvCell)
            .join(","),
        );
        body = [header.join(","), ...rows].join("\n");
        type = "text/csv;charset=utf-8";
      }

      const url = URL.createObjectURL(new Blob([body], { type }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${base}.${format}`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error ? downloadError.message : "Could not build the report",
      );
    } finally {
      setDownloading(null);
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
    return <LoadingOverlay label="Loading import runs…" />;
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
      <EmptyState
        action={
          <pre className="card max-w-full overflow-x-auto" style={{ textAlign: "left" }}>
            {`ATLASSIAN_EMAIL=... ATLASSIAN_TOKEN=... APP_SECRET=... \\
pnpm --filter @app/worker cli import:confluence \\
  --config import-confluence.json --dry-run`}
          </pre>
        }
        description="Start a Confluence dry run from the worker CLI. The run and its progress will appear here."
        icon={<FileDown aria-hidden="true" className="nav-icon" />}
        title="No import runs yet"
      />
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
                <button
                  className="btn btn--ghost btn--sm"
                  disabled={downloading === `${run.id}:csv`}
                  onClick={() => void downloadReport(run.id, "csv")}
                  type="button"
                >
                  {downloading === `${run.id}:csv` ? "Preparing…" : "Report CSV"}
                </button>
                <button
                  className="btn btn--ghost btn--sm"
                  disabled={downloading === `${run.id}:json`}
                  onClick={() => void downloadReport(run.id, "json")}
                  type="button"
                >
                  {downloading === `${run.id}:json` ? "Preparing…" : "Report JSON"}
                </button>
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
