"use client";

import { normalizeProjectKey, projectKeyError, suggestProjectKey } from "@app/core/project-key";
import { buttonVariants, Input, Select } from "@app/ui";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import "../space-card.css";
import "@/components/modal.css";

type Access = "private" | "view" | "edit";

export function NewSpaceDialog() {
  const t = useTranslations("spaces");
  const common = useTranslations("common");
  const router = useRouter();
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyEdited, setKeyEdited] = useState(false);
  const [access, setAccess] = useState<Access>("view");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => nameRef.current?.focus(), 0);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const normalizedKey = normalizeProjectKey(key);
  const keyProblem = normalizedKey ? projectKeyError(normalizedKey) : null;

  async function create() {
    if (!name.trim() || keyProblem || pending) return;
    setPending(true);
    setError(null);

    try {
      await trpc.spaces.create.mutate({
        name,
        key: normalizedKey,
        defaultRole: access === "edit" ? "editor" : access === "view" ? "viewer" : null,
      });
      setOpen(false);
      setName("");
      setKey("");
      setKeyEdited(false);
      router.refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the space");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        className={buttonVariants({ variant: "primary" })}
        onClick={() => setOpen(true)}
        type="button"
      >
        <Plus className="size-4 shrink-0" aria-hidden="true" />
        {t("newSpace")}
      </button>

      {open ? (
        <div className="modal-backdrop" role="presentation">
          <div aria-labelledby={titleId} aria-modal="true" className="modal" role="dialog">
            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ justifyContent: "space-between" }}
            >
              <h2
                className="mb-[var(--space-5)] text-[length:var(--text-md)] font-[number:var(--weight-semibold)]"
                id={titleId}
                style={{ margin: 0 }}
              >
                {t("newSpace")}
              </h2>
              <button
                aria-label={common("cancel")}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
                onClick={() => setOpen(false)}
                type="button"
              >
                <X className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div style={{ marginTop: "var(--space-5)" }}>
              <label className="grid gap-[var(--space-2)] mb-[var(--space-5)]" htmlFor="space-name">
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {t("name")}
                </span>
                <Input
                  id="space-name"
                  onChange={(event) => {
                    setName(event.target.value);
                    if (!keyEdited) setKey(suggestProjectKey(event.target.value));
                  }}
                  ref={nameRef}
                  value={name}
                />
              </label>

              <label className="grid gap-[var(--space-2)] mb-[var(--space-5)]" htmlFor="space-key">
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {t("key")}
                </span>
                <Input
                  className="font-[family-name:var(--font-mono)]"
                  id="space-key"
                  maxLength={10}
                  onChange={(event) => {
                    setKeyEdited(true);
                    setKey(normalizeProjectKey(event.target.value));
                  }}
                  value={key}
                />
                {keyProblem ? <span className="field-error">{t("key")}</span> : null}
              </label>

              <label
                className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
                htmlFor="space-access"
              >
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {t("access")}
                </span>
                <Select
                  id="space-access"
                  onChange={(event) => setAccess(event.target.value as Access)}
                  value={access}
                >
                  <option value="private">{t("private")}</option>
                  <option value="view">{t("view")}</option>
                  <option value="edit">{t("edit")}</option>
                </Select>
              </label>
            </div>

            {error ? (
              <p
                className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            <div
              className="flex flex-wrap items-center gap-[var(--space-3)]"
              style={{ justifyContent: "flex-end", marginTop: "var(--space-5)" }}
            >
              <button className={buttonVariants()} onClick={() => setOpen(false)} type="button">
                {common("cancel")}
              </button>
              <button
                className={buttonVariants({ variant: "primary" })}
                disabled={pending || !name.trim() || Boolean(keyProblem)}
                onClick={() => void create()}
                type="button"
              >
                {pending ? t("creating") : t("create")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
