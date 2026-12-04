import { can, getProjectByKey, resolveProjectContext } from "@app/core";
import { ArrowRight, ListTree, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
};

export default async function ProjectSettingsPage({ params }: PageProps) {
  const { key } = await params;
  const auth = await getSessionAuth();

  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();
  const project = await getProjectByKey(db, key);

  if (!project) {
    notFound();
  }

  const context = await resolveProjectContext(db, {
    projectId: project.id,
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });

  if (!context || !can(context.access, "view")) {
    notFound();
  }

  const t = await getTranslations("issues");
  const nav = await getTranslations("nav");
  const fields = await getTranslations("fields");
  const members = await getTranslations("members");

  const cards = [
    can(context.access, "manage_workflow")
      ? {
          href: `/p/${project.key}/settings/workflow`,
          icon: ListTree,
          title: t("workflowSettings"),
          copy: t("workflowSettingsCopy"),
        }
      : null,
    can(context.access, "manage_labels")
      ? {
          href: `/p/${project.key}/settings/fields`,
          icon: SlidersHorizontal,
          title: fields("title"),
          copy: fields("subtitle"),
        }
      : null,
    can(context.access, "manage_members")
      ? {
          href: `/p/${project.key}/settings/members`,
          icon: Users,
          title: members("title"),
          copy: members("subtitle"),
        }
      : null,
  ].filter((card): card is NonNullable<typeof card> => card !== null);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{nav("settings")}</span>
          <h1 className="h1">{project.name}</h1>
          <p className="sub">{t("settingsSubtitle")}</p>
        </div>
      </div>

      <div className="settings-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link className="space-card" href={card.href} key={card.href}>
              <div className="space-card-head">
                <span className="space-card-icon">
                  <Icon aria-hidden="true" className="nav-icon" />
                </span>
              </div>
              <div>
                <h2 className="space-card-title">{card.title}</h2>
                <p className="space-card-copy">{card.copy}</p>
              </div>
              <div className="space-card-foot">
                <span className="mono">{project.key}</span>
                <ArrowRight aria-hidden="true" className="nav-icon" />
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
