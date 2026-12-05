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
  Textarea,
  Toast,
} from "@app/ui";
import { Clock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Worklog = Awaited<ReturnType<typeof trpc.worklogs.list.query>>["items"][number];

function formatDuration(seconds: number, locale: string): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (locale.startsWith("ja")) {
    return `${hours > 0 ? `${hours}時間` : ""}${minutes > 0 ? `${minutes}分` : ""}` || "0分";
  }
  return `${hours > 0 ? `${hours}h ` : ""}${minutes > 0 ? `${minutes}m` : ""}`.trim() || "0m";
}

function splitDuration(seconds: number): { hours: string; minutes: string } {
  return {
    hours: String(Math.floor(seconds / 3600)),
    minutes: String(Math.round((seconds % 3600) / 60)),
  };
}

export function IssueWorklogs({ issueId, canLog }: { issueId: string; canLog: boolean }) {
  const t = useTranslations("worklogs");
  const locale = useLocale();
  const [items, setItems] = useState<Worklog[]>([]);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("30");
  const [comment, setComment] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await trpc.worklogs.list.query({ issueId });
      setItems(result.items);
      setTotalSeconds(result.totalSeconds);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("error"));
    } finally {
      setLoading(false);
    }
  }, [issueId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action();
      await load();
      setEditingId(null);
      setDate(new Date().toISOString().slice(0, 10));
      setHours("0");
      setMinutes("30");
      setComment("");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("error"));
    } finally {
      setPending(false);
    }
  }

  function secondsFrom(hoursValue: string, minutesValue: string): number {
    return (
      Math.max(0, Number(hoursValue) || 0) * 3600 + Math.max(0, Number(minutesValue) || 0) * 60
    );
  }

  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const seconds = secondsFrom(hours, minutes);
    if (seconds < 60) {
      setError(t("error"));
      return;
    }
    await run(() =>
      trpc.worklogs.create.mutate({
        issueId,
        startedAt: date,
        timeSpentSeconds: seconds,
        comment: comment.trim() || null,
      }),
    );
  }

  async function save(worklog: Worklog) {
    const seconds = secondsFrom(hours, minutes);
    if (seconds < 60) {
      setError(t("error"));
      return;
    }
    await run(() =>
      trpc.worklogs.update.mutate({
        worklogId: worklog.id,
        startedAt: date,
        timeSpentSeconds: seconds,
        comment: comment.trim() || null,
      }),
    );
  }

  function beginEdit(worklog: Worklog) {
    setEditingId(worklog.id);
    setDate(worklog.startedAt.slice(0, 10));
    const parts = splitDuration(worklog.timeSpentSeconds);
    setHours(parts.hours);
    setMinutes(parts.minutes);
    setComment(worklog.comment ?? "");
  }

  return (
    <Card>
      {error ? (
        <Toast role="alert" tone="danger">
          {error}
        </Toast>
      ) : null}
      <CardHeader>
        <div className="flex items-center gap-[var(--space-2)]">
          <Clock aria-hidden="true" className="size-4 text-fg-subtle" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <span className="text-[length:var(--text-sm)] text-fg-muted">
          {t("total")}: {formatDuration(totalSeconds, locale)}
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-[var(--space-4)]">
        {canLog ? (
          <form className="flex flex-wrap items-end gap-[var(--space-3)]" onSubmit={add}>
            <Field className="min-w-[9rem]">
              <FieldLabel htmlFor="worklog-date">{t("date")}</FieldLabel>
              <Input
                id="worklog-date"
                onChange={(event) => setDate(event.target.value)}
                type="date"
                value={date}
              />
            </Field>
            <Field className="w-[5rem]">
              <FieldLabel htmlFor="worklog-hours">{t("hours")}</FieldLabel>
              <Input
                id="worklog-hours"
                inputMode="numeric"
                min={0}
                onChange={(event) => setHours(event.target.value)}
                type="number"
                value={hours}
              />
            </Field>
            <Field className="w-[5rem]">
              <FieldLabel htmlFor="worklog-minutes">{t("minutes")}</FieldLabel>
              <Input
                id="worklog-minutes"
                inputMode="numeric"
                max={59}
                min={0}
                onChange={(event) => setMinutes(event.target.value)}
                type="number"
                value={minutes}
              />
            </Field>
            <Field className="min-w-[12rem] flex-1">
              <FieldLabel htmlFor="worklog-comment">{t("comment")}</FieldLabel>
              <Input
                id="worklog-comment"
                onChange={(event) => setComment(event.target.value)}
                placeholder={t("commentPlaceholder")}
                value={comment}
              />
            </Field>
            <Button disabled={pending} type="submit" variant="primary">
              {pending ? t("adding") : t("add")}
            </Button>
          </form>
        ) : null}

        {loading ? null : items.length === 0 ? (
          <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("empty")}</p>
        ) : (
          <div className="flex flex-col divide-y divide-line-subtle">
            {items.map((worklog) => (
              <div
                className="flex flex-col gap-[var(--space-2)] py-[var(--space-3)]"
                key={worklog.id}
              >
                {editingId === worklog.id ? (
                  <div className="flex flex-wrap items-end gap-[var(--space-3)]">
                    <Field className="min-w-[9rem]">
                      <FieldLabel htmlFor={`worklog-edit-date-${worklog.id}`}>
                        {t("date")}
                      </FieldLabel>
                      <Input
                        id={`worklog-edit-date-${worklog.id}`}
                        onChange={(event) => setDate(event.target.value)}
                        type="date"
                        value={date}
                      />
                    </Field>
                    <Field className="w-[5rem]">
                      <FieldLabel htmlFor={`worklog-edit-hours-${worklog.id}`}>
                        {t("hours")}
                      </FieldLabel>
                      <Input
                        id={`worklog-edit-hours-${worklog.id}`}
                        onChange={(event) => setHours(event.target.value)}
                        type="number"
                        value={hours}
                      />
                    </Field>
                    <Field className="w-[5rem]">
                      <FieldLabel htmlFor={`worklog-edit-minutes-${worklog.id}`}>
                        {t("minutes")}
                      </FieldLabel>
                      <Input
                        id={`worklog-edit-minutes-${worklog.id}`}
                        onChange={(event) => setMinutes(event.target.value)}
                        type="number"
                        value={minutes}
                      />
                    </Field>
                    <Field className="min-w-[12rem] flex-1">
                      <FieldLabel htmlFor={`worklog-edit-comment-${worklog.id}`}>
                        {t("comment")}
                      </FieldLabel>
                      <Textarea
                        id={`worklog-edit-comment-${worklog.id}`}
                        onChange={(event) => setComment(event.target.value)}
                        rows={2}
                        value={comment}
                      />
                    </Field>
                    <Button
                      disabled={pending}
                      onClick={() => void save(worklog)}
                      size="sm"
                      type="button"
                      variant="primary"
                    >
                      {t("save")}
                    </Button>
                    <Button
                      onClick={() => setEditingId(null)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {t("cancel")}
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-[var(--space-3)] text-[length:var(--text-sm)]">
                      <strong>{formatDuration(worklog.timeSpentSeconds, locale)}</strong>
                      <span className="text-fg-subtle">{worklog.startedAt.slice(0, 10)}</span>
                      <span className="text-fg-subtle">
                        {t("loggedBy", { name: worklog.author.name ?? worklog.author.email })}
                      </span>
                      {worklog.canEdit ? (
                        <Button
                          onClick={() => beginEdit(worklog)}
                          size="sm"
                          type="button"
                          variant="ghost"
                        >
                          {t("edit")}
                        </Button>
                      ) : null}
                      {worklog.canDelete ? (
                        <Button
                          onClick={() => {
                            if (window.confirm(t("delete"))) {
                              void run(() =>
                                trpc.worklogs.delete.mutate({ worklogId: worklog.id }),
                              );
                            }
                          }}
                          size="sm"
                          type="button"
                          variant="danger-ghost"
                        >
                          {t("delete")}
                        </Button>
                      ) : null}
                    </div>
                    {worklog.comment ? (
                      <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">
                        {worklog.comment}
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
