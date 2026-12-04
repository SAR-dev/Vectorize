import { listSpaces } from "@app/core";
import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { NewSpaceDialog } from "./new-space-dialog";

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
      <div className="page-head">
        <div>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("subtitle")}</p>
        </div>
        {auth ? <NewSpaceDialog /> : null}
      </div>

      {!auth ? (
        <div className="empty">
          <strong>{t("signIn")}</strong>
          <Link className="btn btn--primary" href="/login" style={{ marginTop: "var(--space-5)" }}>
            Sign in
          </Link>
        </div>
      ) : null}

      {auth && rows.length === 0 ? (
        <div className="empty">
          <div className="empty-mark">
            <BookOpen className="nav-icon" aria-hidden="true" />
          </div>
          <strong>{t("empty")}</strong>
          <p className="card-copy" style={{ maxWidth: 480, marginInline: "auto" }}>
            {t("emptyCopy")}
          </p>
        </div>
      ) : null}

      {rows.length > 0 ? (
        <div className="space-grid">
          {rows.map((space) => (
            <Link className="space-card" href={`/s/${space.key}`} key={space.id}>
              <div className="space-card-head">
                <span className="space-card-icon">
                  <BookOpen className="nav-icon" aria-hidden="true" />
                </span>
                <span className="badge">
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
                <ArrowRight aria-hidden="true" className="nav-icon" />
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </>
  );
}
