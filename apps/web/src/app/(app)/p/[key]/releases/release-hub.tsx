"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Toast,
} from "@app/ui";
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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("name")}</TableHead>
                    <TableHead>{t("date")}</TableHead>
                    <TableHead>{t("progress")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {releases.map((release) => (
                    <TableRow key={release.id}>
                      <TableCell>
                        <div className="font-[number:var(--weight-medium)]">{release.name}</div>
                        {release.description ? (
                          <div className="text-[length:var(--text-xs)] text-fg-subtle">
                            {release.description}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-fg-muted">
                        {release.releaseDate ?? t("none")}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {release.done}/{release.total}
                      </TableCell>
                      <TableCell>
                        <Badge variant={release.releasedAt ? "success" : "neutral"}>
                          {release.releasedAt ? t("released") : t("unreleased")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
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
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
