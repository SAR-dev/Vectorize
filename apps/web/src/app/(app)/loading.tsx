import { getTranslations } from "next-intl/server";
import { LoadingPage } from "@/components/loading-overlay";

export default async function AppLoading() {
  const t = await getTranslations("common");
  return <LoadingPage label={t("loading")} />;
}
