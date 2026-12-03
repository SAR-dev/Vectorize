"use client";

import { useMemo, useState } from "react";

export function MappingBuilder() {
  const [baseUrl, setBaseUrl] = useState("https://your-site.atlassian.net");
  const [spaceKeys, setSpaceKeys] = useState("DOCS, ENG");
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [includeVersionHistory, setIncludeVersionHistory] = useState(true);
  const [userOverrides, setUserOverrides] = useState("{}");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const keys = spaceKeys
    .split(",")
    .map((key) => key.trim().toUpperCase())
    .filter(Boolean);

  const config = useMemo(() => {
    let overrides: Record<string, string> = {};
    try {
      overrides = JSON.parse(userOverrides || "{}") as Record<string, string>;
    } catch {
      overrides = {};
    }

    return {
      baseUrl,
      spaceKeys: keys,
      includeVersionHistory,
      spaceKeyMap: Object.fromEntries(
        keys
          .map((key) => [key, (targets[key] ?? key).trim().toUpperCase()])
          .filter(([source, target]) => source && target && source !== target),
      ),
      userOverrides: overrides,
    };
  }, [baseUrl, includeVersionHistory, keys, targets, userOverrides]);

  const json = JSON.stringify(config, null, 2);

  function validate(): boolean {
    try {
      const parsed = JSON.parse(userOverrides || "{}") as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("User overrides must be a JSON object");
      }
      setError(null);
      return true;
    } catch (validationError) {
      setError(
        validationError instanceof Error ? validationError.message : "Invalid user overrides",
      );
      return false;
    }
  }

  async function copy() {
    if (!validate()) {
      return;
    }
    await navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function download() {
    if (!validate()) {
      return;
    }
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "import-confluence.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid">
      <section className="card card--wide">
        <h2 className="card-title">Mapping</h2>
        <p className="card-copy">
          Build the non-secret config for the CLI. Enter credentials only through environment
          variables; this file never contains the API token.
        </p>

        <label className="field" htmlFor="confluence-base-url">
          <span className="label">Confluence base URL</span>
          <input
            className="input"
            id="confluence-base-url"
            onChange={(event) => setBaseUrl(event.target.value)}
            value={baseUrl}
          />
        </label>

        <label className="field" htmlFor="confluence-space-keys">
          <span className="label">Source space keys</span>
          <input
            className="input mono"
            id="confluence-space-keys"
            onChange={(event) => setSpaceKeys(event.target.value)}
            value={spaceKeys}
          />
        </label>

        <div className="stack">
          {keys.map((key) => (
            <label className="field" htmlFor={`target-${key}`} key={key}>
              <span className="label">{key} target key</span>
              <input
                className="input mono"
                id={`target-${key}`}
                maxLength={10}
                onChange={(event) =>
                  setTargets((current) => ({ ...current, [key]: event.target.value }))
                }
                value={targets[key] ?? key}
              />
            </label>
          ))}
        </div>

        <label className="row" htmlFor="include-version-history">
          <input
            checked={includeVersionHistory}
            id="include-version-history"
            onChange={(event) => setIncludeVersionHistory(event.target.checked)}
            type="checkbox"
          />
          <span>Import up to 50 page versions per page</span>
        </label>

        <label className="field" htmlFor="user-overrides">
          <span className="label">User overrides (JSON: account ID → email)</span>
          <textarea
            className="input mono"
            id="user-overrides"
            onChange={(event) => setUserOverrides(event.target.value)}
            rows={5}
            value={userOverrides}
          />
        </label>

        {error ? (
          <p className="notice notice--danger" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="card card--wide">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 className="card-title">import-confluence.json</h2>
          <div className="row">
            <button className="btn btn--sm" onClick={() => void copy()} type="button">
              {copied ? "Copied" : "Copy"}
            </button>
            <button className="btn btn--primary btn--sm" onClick={download} type="button">
              Download
            </button>
          </div>
        </div>
        <pre style={{ overflowX: "auto", whiteSpace: "pre-wrap" }}>{json}</pre>
        <p className="card-copy">
          Run a dry run first, then commit:
          <br />
          <span className="mono">
            pnpm --filter @app/worker cli import:confluence --config import-confluence.json
            --dry-run
          </span>
        </p>
      </section>
    </div>
  );
}
