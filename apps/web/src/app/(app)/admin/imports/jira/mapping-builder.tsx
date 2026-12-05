"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
} from "@app/ui";
import { useState } from "react";

export function JiraMappingBuilder() {
  const [baseUrl, setBaseUrl] = useState("https://example.atlassian.net");
  const [projectKey, setProjectKey] = useState("");
  const [targetProjectKey, setTargetProjectKey] = useState("");
  const [includeAttachments, setIncludeAttachments] = useState(true);

  const config = {
    baseUrl: baseUrl.trim(),
    projectKey: projectKey.trim(),
    ...(targetProjectKey.trim() ? { targetProjectKey: targetProjectKey.trim() } : {}),
    includeAttachments,
  };
  const json = JSON.stringify(config, null, 2);
  const command = `pnpm app import:jira --config jira.json --dry-run\npnpm app import:jira --config jira.json`;

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      <Card>
        <CardHeader>
          <CardTitle>Config</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-4)]">
          <Field>
            <FieldLabel htmlFor="jira-base-url">Base URL</FieldLabel>
            <Input
              id="jira-base-url"
              onChange={(event) => setBaseUrl(event.target.value)}
              value={baseUrl}
            />
          </Field>
          <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="jira-project-key">Jira project key</FieldLabel>
              <Input
                id="jira-project-key"
                onChange={(event) => setProjectKey(event.target.value.toUpperCase())}
                placeholder="ENG"
                value={projectKey}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="jira-target-key">Target project key (optional)</FieldLabel>
              <Input
                id="jira-target-key"
                onChange={(event) => setTargetProjectKey(event.target.value.toUpperCase())}
                placeholder="Leave blank to create a private project"
                value={targetProjectKey}
              />
            </Field>
          </div>
          <label
            className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
            htmlFor="jira-include-attachments"
          >
            <Checkbox
              checked={includeAttachments}
              id="jira-include-attachments"
              onChange={(event) => setIncludeAttachments(event.target.checked)}
            />
            Import attachments
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>jira.json</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="font-[family-name:var(--font-mono)] overflow-x-auto rounded-lg border border-line-subtle bg-subtle p-[var(--space-4)] text-[length:var(--text-xs)]">
            {json}
          </pre>
          <div className="mt-[var(--space-3)] flex gap-[var(--space-2)]">
            <Button
              onClick={() => void navigator.clipboard?.writeText(json)}
              type="button"
              variant="secondary"
            >
              Copy JSON
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Run</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mt-0 text-[length:var(--text-sm)] text-fg-muted">
            Set <code className="font-[family-name:var(--font-mono)]">ATLASSIAN_EMAIL</code>,{" "}
            <code className="font-[family-name:var(--font-mono)]">ATLASSIAN_TOKEN</code>, and{" "}
            <code className="font-[family-name:var(--font-mono)]">APP_SECRET</code>, then run:
          </p>
          <pre className="font-[family-name:var(--font-mono)] overflow-x-auto rounded-lg border border-line-subtle bg-subtle p-[var(--space-4)] text-[length:var(--text-xs)]">
            {command}
          </pre>
          <div className="mt-[var(--space-3)]">
            <Button
              onClick={() => void navigator.clipboard?.writeText(command)}
              type="button"
              variant="secondary"
            >
              Copy commands
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
