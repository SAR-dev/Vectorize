import { listSpaces } from "@app/core";
import { BookOpen } from "lucide-react";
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
        <div className="list">
          {rows.map((space) => (
            <Link className="list-row" href={`/s/${space.key}`} key={space.id}>
              <div className="row">
                <span className="badge badge--accent mono">{space.key}</span>
                <div>
                  <strong>{space.name}</strong>
                  <div className="subtle">{space.description ?? ""}</div>
                </div>
              </div>
              <span className="subtle">
                {space.defaultRole === "editor"
                  ? t("edit")
                  : space.defaultRole === "viewer"
                    ? t("view")
                    : t("private")}
              </span>
            </Link>
          ))}
        </div>
      ) : null}
    </>
  );
}
