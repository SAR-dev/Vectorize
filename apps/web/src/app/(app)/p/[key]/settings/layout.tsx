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
    <div className="grid grid-cols-[180px_minmax(0,1fr)] items-start gap-[var(--space-7)] max-[1024px]:grid-cols-1 max-[1024px]:gap-[var(--space-5)]">
      <SettingsNav projectKey={key} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
