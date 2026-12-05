"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  Input,
  Toast,
} from "@app/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Hook = {
  id: string;
  name: string;
  url: string;
  events: string[];
  enabled: boolean;
  failureCount: number;
  disabledAt: string | null;
};
type Delivery = {
  id: string;
  webhookName: string | null;
  eventType: string;
  status: string;
  attempts: number;
  responseStatus: number | null;
  error: string | null;
  createdAt: string;
  deliveredAt: string | null;
};

const events = ["issue.created", "issue.updated", "comment.created", "issue.deleted"] as const;

export function WebhookSettings({
  projectId,
  initialHooks,
  initialDeliveries,
}: {
  projectId: string;
  initialHooks: Hook[];
  initialDeliveries: Delivery[];
}) {
  const t = useTranslations("webhooks");
  const [hooks, setHooks] = useState(initialHooks);
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [selected, setSelected] = useState<string[]>(["issue.created", "issue.updated"]);
  const [secret, setSecret] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function reload() {
    const [nextHooks, nextDeliveries] = await Promise.all([
      trpc.webhooks.list.query({ projectId }),
      trpc.webhooks.deliveries.query({ projectId }),
    ]);
    setHooks(
      nextHooks.map((hook) => ({
        ...hook,
        disabledAt: hook.disabledAt ? new Date(hook.disabledAt).toISOString() : null,
      })) as Hook[],
    );
    setDeliveries(
      nextDeliveries.map((delivery) => ({
        ...delivery,
        createdAt: new Date(delivery.createdAt).toISOString(),
        deliveredAt: delivery.deliveredAt ? new Date(delivery.deliveredAt).toISOString() : null,
      })) as Delivery[],
    );
  }

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    try {
      await action();
      await reload();
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      const created = await trpc.webhooks.create.mutate({
        projectId,
        name: name.trim(),
        url: url.trim(),
        events: selected as Array<(typeof events)[number]>,
      });
      setSecret(created.secret);
      setName("");
      setUrl("");
      await reload();
      setNotice({ tone: "neutral", text: t("created") });
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  async function rotate(hook: Hook) {
    setPending(true);
    try {
      const updated = await trpc.webhooks.update.mutate({
        projectId,
        webhookId: hook.id,
        rotateSecret: true,
      });
      setSecret(updated.secret ?? null);
      await reload();
    } catch (error) {
      setNotice({
        tone: "danger",
        text: error instanceof Error ? error.message : t("error"),
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {notice ? (
        <Toast role={notice.tone === "danger" ? "alert" : "status"} tone={notice.tone}>
          {notice.text}
        </Toast>
      ) : null}

      {secret ? (
        <div className="rounded-lg border border-accent-subtle bg-accent-subtle p-[var(--space-4)]">
          <strong className="text-[length:var(--text-sm)]">{t("secretTitle")}</strong>
          <p className="my-[var(--space-2)] text-[length:var(--text-xs)] text-fg-muted">
            {t("secretCopy")}
          </p>
          <code className="font-[family-name:var(--font-mono)] break-all text-[length:var(--text-xs)]">
            {secret}
          </code>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("createTitle")}</CardTitle>
            <p className="mt-[var(--space-2)] mb-0 text-[length:var(--text-sm)] text-fg-muted">
              {t("createCopy")}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-[var(--space-4)]" onSubmit={create}>
            <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="webhook-name">{t("name")}</FieldLabel>
                <Input
                  id="webhook-name"
                  onChange={(event) => setName(event.target.value)}
                  required
                  value={name}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="webhook-url">{t("url")}</FieldLabel>
                <Input
                  id="webhook-url"
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://example.com/hooks/vectorize"
                  required
                  type="url"
                  value={url}
                />
              </Field>
            </div>
            <fieldset className="m-0 flex flex-col gap-[var(--space-2)] border-0 p-0">
              <legend className="mb-[var(--space-2)] text-[length:var(--text-sm)] font-[number:var(--weight-semibold)]">
                {t("events")}
              </legend>
              <div className="grid gap-[var(--space-2)] sm:grid-cols-2">
                {events.map((event) => (
                  <label
                    className="flex items-center gap-[var(--space-2)] text-[length:var(--text-sm)]"
                    htmlFor={`webhook-event-${event}`}
                    key={event}
                  >
                    <Checkbox
                      checked={selected.includes(event)}
                      id={`webhook-event-${event}`}
                      onChange={(input) =>
                        setSelected(
                          input.target.checked
                            ? [...selected, event]
                            : selected.filter((entry) => entry !== event),
                        )
                      }
                    />
                    {t(`event_${event.replace(".", "_")}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <Button disabled={pending || selected.length === 0} type="submit" variant="primary">
                {pending ? t("creating") : t("create")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("existingTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-3)]">
          {hooks.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("empty")}</p>
          ) : (
            hooks.map((hook) => (
              <div
                className="flex flex-col gap-[var(--space-3)] rounded-lg border border-line-subtle p-[var(--space-4)] md:flex-row md:items-start md:justify-between"
                key={hook.id}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                    <strong className="text-[length:var(--text-sm)]">{hook.name}</strong>
                    <Badge variant={hook.enabled ? "success" : "neutral"}>
                      {hook.enabled ? t("enabled") : t("disabled")}
                    </Badge>
                    {hook.failureCount > 0 ? (
                      <Badge variant="warning">{t("failures", { count: hook.failureCount })}</Badge>
                    ) : null}
                  </div>
                  <p className="font-[family-name:var(--font-mono)] mt-[var(--space-2)] mb-0 break-all text-[length:var(--text-xs)] text-fg-muted">
                    {hook.url}
                  </p>
                  <p className="mt-[var(--space-1)] mb-0 text-[length:var(--text-xs)] text-fg-subtle">
                    {hook.events.map((event) => t(`event_${event.replace(".", "_")}`)).join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-[var(--space-2)]">
                  <Button
                    disabled={pending}
                    onClick={() =>
                      void run(() => trpc.webhooks.test.mutate({ projectId, webhookId: hook.id }))
                    }
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {t("test")}
                  </Button>
                  <Button
                    disabled={pending}
                    onClick={() => void rotate(hook)}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {t("rotate")}
                  </Button>
                  <Button
                    disabled={pending}
                    onClick={() =>
                      void run(() =>
                        trpc.webhooks.update.mutate({
                          projectId,
                          webhookId: hook.id,
                          enabled: !hook.enabled,
                        }),
                      )
                    }
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {hook.enabled ? t("disable") : t("enable")}
                  </Button>
                  <Button
                    disabled={pending}
                    onClick={() =>
                      void run(() => trpc.webhooks.delete.mutate({ projectId, webhookId: hook.id }))
                    }
                    size="sm"
                    type="button"
                    variant="danger-ghost"
                  >
                    {t("delete")}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("deliveriesTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-[var(--space-2)]">
          {deliveries.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("deliveriesEmpty")}</p>
          ) : (
            deliveries.map((delivery) => (
              <div
                className="flex flex-wrap items-center gap-[var(--space-2)] border-b border-line-subtle pb-[var(--space-2)] text-[length:var(--text-sm)] last:border-0"
                key={delivery.id}
              >
                <Badge
                  variant={
                    delivery.status === "success"
                      ? "success"
                      : delivery.status === "dead"
                        ? "danger"
                        : "warning"
                  }
                >
                  {t(`status_${delivery.status}`)}
                </Badge>
                <span>{delivery.webhookName ?? t("deletedHook")}</span>
                <span className="font-[family-name:var(--font-mono)] text-fg-muted">
                  {delivery.eventType}
                </span>
                <span className="text-fg-subtle">
                  {t("attempts", { count: delivery.attempts })}
                </span>
                {delivery.responseStatus ? (
                  <span className="text-fg-subtle">{delivery.responseStatus}</span>
                ) : null}
                {delivery.error ? <span className="text-danger">{delivery.error}</span> : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
