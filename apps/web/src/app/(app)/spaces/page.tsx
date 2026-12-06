import { listSpaces } from "@app/core";
import { buttonVariants, EmptyState, PageHeader } from "@app/ui";
import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { NewSpaceDialog } from "./new-space-dialog";
import "../space-card.css";

export const dynamic = "force-dynamic";

export default async function SpacesPage() {
  const t = await getTranslations("spaces");
  const auth = await getSessionAuth();
  const rows = auth
    ? await listSpaces(getDb(), {
        userId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
      })
    : [];

  return (
    <>
      <PageHeader
        actions={auth ? <NewSpaceDialog /> : undefined}
        description={t("subtitle")}
        title={t("title")}
      />

      {!auth ? (
        <EmptyState
          action={
            <Link className={buttonVariants({ variant: "primary" })} href="/login">
              {t("signIn")}
            </Link>
          }
          description={t("subtitle")}
          icon={<BookOpen aria-hidden="true" className="size-4 shrink-0" />}
          title={t("signIn")}
        />
      ) : null}

      {auth && rows.length === 0 ? (
        <EmptyState
          description={t("emptyCopy")}
          icon={<BookOpen aria-hidden="true" className="size-4 shrink-0" />}
          title={t("empty")}
        />
      ) : null}

      {rows.length > 0 ? (
        <div className="space-grid">
          {rows.map((space) => (
            <Link className="space-card" href={`/s/${space.key}`} key={space.id}>
              <div className="space-card-head">
                <span className="space-card-icon">
                  <BookOpen className="size-4 shrink-0" aria-hidden="true" />
                </span>
                <span className="inline-flex items-center gap-[var(--space-2)] rounded-full bg-muted px-[var(--space-4)] py-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {space.defaultRole === "editor"
                    ? t("edit")
                    : space.defaultRole === "viewer"
                      ? t("view")
                      : t("private")}
                </span>
              </div>
              <div>
                <h2 className="space-card-title">{space.name}</h2>
                {space.description ? <p className="space-card-copy">{space.description}</p> : null}
              </div>
              <div className="space-card-foot">
                <span className="space-key">{space.key}</span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </>
  );
}
