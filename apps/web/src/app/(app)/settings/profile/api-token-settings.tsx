"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  Select,
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Token = Awaited<ReturnType<typeof trpc.apiTokens.list.query>>[number];

export function ApiTokenSettings() {
  const t = useTranslations("apiTokens");
  const [tokens, setTokens] = useState<Token[]>([]);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<"read" | "read_write">("read_write");
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function reload() {
    setTokens(await trpc.apiTokens.list.query());
  }

  useEffect(() => {
    void trpc.apiTokens.list
      .query()
      .then(setTokens)
      .catch(() => undefined);
  }, []);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      const result = await trpc.apiTokens.create.mutate({ name: name.trim(), scope });
      setCreated(result.token);
      setName("");
      await reload();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : t("error"));
    }
  }

  async function revoke(tokenId: string) {
    await trpc.apiTokens.revoke.mutate({ tokenId });
    await reload();
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{t("title")}</CardTitle>
          <p className="mt-[var(--space-2)] text-[length:var(--text-sm)] text-fg-muted">
            {t("subtitle")}
          </p>
          <a
            className="text-[length:var(--text-sm)] text-accent underline-offset-2 hover:underline"
            href="/api/v1/openapi"
            rel="noreferrer"
            target="_blank"
          >
            {t("openapi")}
          </a>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-[var(--space-4)]">
        <form className="flex flex-wrap items-end gap-[var(--space-3)]" onSubmit={create}>
          <Field className="min-w-[14rem] flex-1">
            <FieldLabel htmlFor="api-token-name">{t("name")}</FieldLabel>
            <Input
              id="api-token-name"
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </Field>
          <Field className="min-w-[10rem]">
            <FieldLabel htmlFor="api-token-scope">{t("scope")}</FieldLabel>
            <Select
              id="api-token-scope"
              onChange={(event) => setScope(event.target.value as "read" | "read_write")}
              value={scope}
            >
              <option value="read_write">{t("scopeWrite")}</option>
              <option value="read">{t("scopeRead")}</option>
            </Select>
          </Field>
          <Button type="submit" variant="primary">
            {t("create")}
          </Button>
        </form>

        {created ? (
          <div className="rounded-lg border border-accent-subtle bg-accent-subtle p-[var(--space-4)]">
            <strong className="text-[length:var(--text-sm)]">{t("token")}</strong>
            <p className="my-[var(--space-2)] text-[length:var(--text-xs)] text-fg-muted">
              {t("tokenCopy")}
            </p>
            <div className="flex flex-wrap items-center gap-[var(--space-2)]">
              <code className="font-[family-name:var(--font-mono)] break-all text-[length:var(--text-xs)]">
                {created}
              </code>
              <Button
                onClick={() => {
                  void navigator.clipboard?.writeText(created);
                  setCopied(true);
                }}
                size="sm"
                type="button"
                variant="secondary"
              >
                {copied ? t("copied") : t("copy")}
              </Button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="m-0 text-[length:var(--text-sm)] text-danger" role="alert">
            {error}
          </p>
        ) : null}

        {tokens.length === 0 ? (
          <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("noTokens")}</p>
        ) : (
          <div className="flex flex-col divide-y divide-line-subtle">
            {tokens.map((token) => (
              <div
                className="flex flex-wrap items-center justify-between gap-[var(--space-2)] py-[var(--space-3)]"
                key={token.id}
              >
                <span className="text-[length:var(--text-sm)]">
                  {token.name} · {token.scope === "read" ? t("scopeRead") : t("scopeWrite")}
                </span>
                <span className="text-[length:var(--text-xs)] text-fg-subtle">
                  {token.revokedAt
                    ? t("revoked")
                    : token.lastUsedAt
                      ? t("lastUsed", { date: token.lastUsedAt.slice(0, 10) })
                      : t("never")}
                </span>
                {!token.revokedAt ? (
                  <Button
                    onClick={() => void revoke(token.id)}
                    size="sm"
                    type="button"
                    variant="danger-ghost"
                  >
                    {t("revoke")}
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
