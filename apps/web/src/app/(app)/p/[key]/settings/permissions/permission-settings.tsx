"use client";

import { Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Toast } from "@app/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type Role = "viewer" | "editor" | "admin";
type Scheme = Record<string, Role[]>;

const actions = [
  "create_content",
  "edit_content",
  "move_content",
  "delete_content",
  "comment",
  "delete_own_comment",
  "delete_any_comment",
  "log_time",
  "delete_any_worklog",
  "manage_workflow",
  "manage_fields",
  "manage_issue_types",
  "manage_board",
  "manage_members",
  "manage_automation",
  "manage_labels",
  "manage_issue_security",
  "archive",
] as const;

export function PermissionSettings({
  projectId,
  initialScheme,
}: {
  projectId: string;
  initialScheme: Scheme;
}) {
  const t = useTranslations("permissions");
  const [scheme, setScheme] = useState(initialScheme);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "neutral" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function allowed(action: string, role: Role): boolean {
    const override = scheme[action];
    if (override) return override.includes(role);
    if (role === "viewer") return action === "view";
    if (role === "editor") {
      return [
        "view",
        "create_content",
        "edit_content",
        "move_content",
        "delete_content",
        "comment",
        "delete_own_comment",
        "log_time",
      ].includes(action);
    }
    return true;
  }

  function toggle(action: string, role: "viewer" | "editor") {
    const current = scheme[action] ?? defaultRoles(action);
    const next = current.includes(role)
      ? current.filter((entry) => entry !== role)
      : [...current, role];
    setScheme({ ...scheme, [action]: next });
  }

  function defaultRoles(action: string): Role[] {
    if (allowedForDefault(action, "editor")) {
      return ["editor", "admin"];
    }
    return ["admin"];
  }

  function allowedForDefault(action: string, role: "editor" | "viewer"): boolean {
    if (role === "viewer") return false;
    return [
      "create_content",
      "edit_content",
      "move_content",
      "delete_content",
      "comment",
      "delete_own_comment",
      "log_time",
    ].includes(action);
  }

  async function save() {
    setPending(true);
    try {
      await trpc.permissions.updateScheme.mutate({ projectId, scheme });
      setNotice({ tone: "neutral", text: t("saved") });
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
    <div className="flex flex-col gap-[var(--space-4)]">
      {notice ? (
        <Toast role={notice.tone === "danger" ? "alert" : "status"} tone={notice.tone}>
          {notice.text}
        </Toast>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("matrixTitle")}</CardTitle>
            <p className="mt-[var(--space-2)] mb-0 text-[length:var(--text-sm)] text-fg-muted">
              {t("matrixCopy")}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[length:var(--text-sm)]">
              <thead className="text-[length:var(--text-xs)] uppercase tracking-[0.04em] text-fg-subtle">
                <tr>
                  <th className="pb-[var(--space-2)]">{t("action")}</th>
                  <th className="pb-[var(--space-2)]">{t("viewer")}</th>
                  <th className="pb-[var(--space-2)]">{t("editor")}</th>
                  <th className="pb-[var(--space-2)]">{t("admin")}</th>
                </tr>
              </thead>
              <tbody>
                {actions.map((action) => (
                  <tr className="border-t border-line-subtle" key={action}>
                    <td className="py-[var(--space-2)]">{t(`action_${action}`)}</td>
                    <td className="py-[var(--space-2)]">
                      <Checkbox
                        aria-label={`${t("viewer")} ${t(`action_${action}`)}`}
                        checked={allowed(action, "viewer")}
                        onChange={() => toggle(action, "viewer")}
                      />
                    </td>
                    <td className="py-[var(--space-2)]">
                      <Checkbox
                        aria-label={`${t("editor")} ${t(`action_${action}`)}`}
                        checked={allowed(action, "editor")}
                        onChange={() => toggle(action, "editor")}
                      />
                    </td>
                    <td className="py-[var(--space-2)] text-fg-subtle">{t("always")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-[var(--space-4)]">
            <Button disabled={pending} onClick={() => void save()} type="button" variant="primary">
              {pending ? t("saving") : t("save")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
