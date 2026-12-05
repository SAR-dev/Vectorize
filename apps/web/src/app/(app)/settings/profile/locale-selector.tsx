"use client";

import { Field, FieldLabel, Select } from "@app/ui";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { LOCALE_COOKIE_NAME, type Locale } from "@/i18n/config";
import { trpc } from "@/lib/trpc";

export function LocaleSelector() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("common");
  const [pending, setPending] = useState(false);

  async function onChange(next: Locale) {
    setPending(true);

    // The cookie makes the choice available to unsigned visitors and to the next request.
    // biome-ignore lint/suspicious/noDocumentCookie: a non-sensitive locale preference needs broad browser support.
    document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;

    try {
      await trpc.auth.setLocale.mutate({ locale: next });
    } catch {
      // The cookie still applies locally even if the profile write fails.
    } finally {
      setPending(false);
      router.refresh();
    }
  }

  return (
    <Field className="mt-[var(--space-5)] mb-[var(--space-5)]">
      <FieldLabel htmlFor="locale-select">{t("language")}</FieldLabel>
      <Select
        disabled={pending}
        id="locale-select"
        onChange={(event) => void onChange(event.target.value as Locale)}
        value={locale}
      >
        <option value="en">{t("english")}</option>
        <option value="ja">{t("japanese")}</option>
      </Select>
    </Field>
  );
}
