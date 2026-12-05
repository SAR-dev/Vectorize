"use client";

import {
  Button,
  Card,
  CardDescription,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Textarea,
} from "@app/ui";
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
    <div className="grid grid-cols-12 gap-[var(--space-6)] max-[760px]:grid-cols-1">
      <Card className="col-span-12 p-[var(--space-6)]">
        <CardTitle>Mapping</CardTitle>
        <CardDescription className="mt-[var(--space-2)]">
          Build the non-secret config for the CLI. Enter credentials only through environment
          variables; this file never contains the API token.
        </CardDescription>

        <div className="mt-[var(--space-5)] flex flex-col gap-[var(--space-4)]">
          <Field>
            <FieldLabel htmlFor="confluence-base-url">Confluence base URL</FieldLabel>
            <Input
              id="confluence-base-url"
              onChange={(event) => setBaseUrl(event.target.value)}
              value={baseUrl}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="confluence-space-keys">Source space keys</FieldLabel>
            <Input
              className="font-[family-name:var(--font-mono)]"
              id="confluence-space-keys"
              onChange={(event) => setSpaceKeys(event.target.value)}
              value={spaceKeys}
            />
          </Field>

          {keys.map((key) => (
            <Field key={key}>
              <FieldLabel htmlFor={`target-${key}`}>{key} target key</FieldLabel>
              <Input
                className="font-[family-name:var(--font-mono)]"
                id={`target-${key}`}
                maxLength={10}
                onChange={(event) =>
                  setTargets((current) => ({ ...current, [key]: event.target.value }))
                }
                value={targets[key] ?? key}
              />
            </Field>
          ))}

          <label
            className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
            htmlFor="include-version-history"
          >
            <Checkbox
              checked={includeVersionHistory}
              id="include-version-history"
              onChange={(event) => setIncludeVersionHistory(event.target.checked)}
            />
            <span>Import up to 50 page versions per page</span>
          </label>

          <Field>
            <FieldLabel htmlFor="user-overrides">
              User overrides (JSON: account ID → email)
            </FieldLabel>
            <Textarea
              className="font-[family-name:var(--font-mono)]"
              id="user-overrides"
              onChange={(event) => setUserOverrides(event.target.value)}
              rows={5}
              value={userOverrides}
            />
          </Field>

          {error ? (
            <p className="m-0 text-[length:var(--text-sm)] text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </Card>

      <Card className="col-span-12 p-[var(--space-6)]">
        <div className="flex items-center justify-between gap-[var(--space-4)]">
          <CardTitle>import-confluence.json</CardTitle>
          <div className="flex items-center gap-[var(--space-2)]">
            <Button onClick={() => void copy()} size="sm" type="button" variant="secondary">
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button onClick={download} size="sm" type="button" variant="primary">
              Download
            </Button>
          </div>
        </div>
        <pre className="mt-[var(--space-4)] overflow-x-auto rounded-md border border-line-subtle bg-subtle p-[var(--space-4)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg">
          {json}
        </pre>
        <CardDescription className="mt-[var(--space-4)]">
          Run a dry run first, then commit:
          <br />
          <span className="font-[family-name:var(--font-mono)]">
            pnpm --filter @app/worker cli import:confluence --config import-confluence.json
            --dry-run
          </span>
        </CardDescription>
      </Card>
    </div>
  );
}
