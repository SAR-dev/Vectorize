import { can, getProjectByKey, resolveProjectContext } from "@app/core";
import { PageHeader } from "@app/ui";
import { ArrowRight, ListPlus, ListTree, Shapes, SlidersHorizontal, Users } from "lucide-react";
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
    can(context.access, "manage_issue_types")
      ? {
          href: `/p/${project.key}/settings/issue-types`,
          icon: Shapes,
          title: t("issueTypesSettings"),
          copy: t("issueTypesSettingsCopy"),
        }
      : null,
    can(context.access, "manage_fields")
      ? {
          href: `/p/${project.key}/settings/custom-fields`,
          icon: ListPlus,
          title: t("customFieldsSettings"),
          copy: t("customFieldsSettingsCopy"),
        }
      : null,
    can(context.access, "manage_labels")
      ? {
          href: `/p/${project.key}/settings/fields`,
          icon: SlidersHorizontal,
          title: fields("title"),
          copy: fields("subtitle", { project: project.name }),
        }
      : null,
    can(context.access, "manage_members")
      ? {
          href: `/p/${project.key}/settings/members`,
          icon: Users,
          title: members("title"),
          copy: members("subtitle", { project: project.name }),
        }
      : null,
  ].filter((card): card is NonNullable<typeof card> => card !== null);

  return (
    <>
      <PageHeader
        description={t("settingsSubtitle")}
        eyebrow={nav("settings")}
        title={project.name}
      />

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
