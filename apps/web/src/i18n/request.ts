import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import en from "../../messages/en.json";
import ja from "../../messages/ja.json";
import { isLocale, LOCALE_COOKIE_NAME, type Locale } from "./config";

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const locale: Locale = isLocale(cookieLocale) ? cookieLocale : "en";

  return {
    locale,
    messages: locale === "ja" ? ja : en,
  };
});
