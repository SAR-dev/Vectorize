"use client";

import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Toast } from "@app/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type Release = {
  id: string;
  name: string;
  description: string | null;
  releaseDate: string | null;
  releasedAt: string | null;
  total: number;
  done: number;
};

export function ReleaseHub({ releases, canManage }: { releases: Release[]; canManage: boolean }) {
  const t = useTranslations("releases");
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function toggle(release: Release) {
    setPending(release.id);
    try {
      await trpc.projects.release.mutate({
        versionId: release.id,
        released: !release.releasedAt,
      });
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("error"));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      {notice ? <Toast tone="danger">{notice}</Toast> : null}
      <Card>
        <CardHeader>
          <CardTitle>{t("versions")}</CardTitle>
        </CardHeader>
        <CardContent>
          {releases.length === 0 ? (
            <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[length:var(--text-sm)]">
                <thead className="text-[length:var(--text-xs)] uppercase tracking-[0.04em] text-fg-subtle">
                  <tr>
                    <th className="pb-[var(--space-2)]">{t("name")}</th>
                    <th className="pb-[var(--space-2)]">{t("date")}</th>
                    <th className="pb-[var(--space-2)]">{t("progress")}</th>
                    <th className="pb-[var(--space-2)]">{t("status")}</th>
                    <th className="pb-[var(--space-2)]" />
                  </tr>
                </thead>
                <tbody>
                  {releases.map((release) => (
                    <tr className="border-t border-line-subtle" key={release.id}>
                      <td className="py-[var(--space-2)]">
                        <div className="font-[number:var(--weight-medium)]">{release.name}</div>
                        {release.description ? (
                          <div className="text-[length:var(--text-xs)] text-fg-subtle">
                            {release.description}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-[var(--space-2)] text-fg-muted">
                        {release.releaseDate ?? t("none")}
                      </td>
                      <td className="py-[var(--space-2)] tabular-nums">
                        {release.done}/{release.total}
                      </td>
                      <td className="py-[var(--space-2)]">
                        <Badge variant={release.releasedAt ? "success" : "neutral"}>
                          {release.releasedAt ? t("released") : t("unreleased")}
                        </Badge>
                      </td>
                      <td className="py-[var(--space-2)] text-right">
                        {canManage ? (
                          <Button
                            disabled={pending === release.id}
                            onClick={() => void toggle(release)}
                            size="sm"
                            type="button"
                            variant="secondary"
                          >
                            {release.releasedAt ? t("unrelease") : t("release")}
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
