import { notFound } from "next/navigation";
import { SettingsNav } from "./settings-nav";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ key: string }>;
};

export default async function ProjectSettingsLayout({ children, params }: LayoutProps) {
  const { key } = await params;

  if (!key) {
    notFound();
  }

  return (
    <div className="settings-layout">
      <SettingsNav projectKey={key} />
      <div className="settings-content">{children}</div>
    </div>
  );
}
