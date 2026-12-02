import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "@app/ui/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Vectorize",
    template: "%s · Vectorize",
  },
  description: "Calm, document-first issue tracking and knowledge base.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
