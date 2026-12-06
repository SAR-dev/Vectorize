import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "@app/ui/tokens.css";
import "nprogress/nprogress.css";
import "./globals.css";
import { RouteProgress } from "@/components/route-progress";
import { ServiceWorkerRegister } from "@/components/service-worker-register";

export const metadata: Metadata = {
  applicationName: "Vectorize",
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  manifest: "/manifest.webmanifest",
  title: {
    default: "Vectorize",
    template: "%s · Vectorize",
  },
  description: "Calm, document-first issue tracking and knowledge base.",
  icons: {
    icon: [
      { url: "/vectorize-icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/icons/icon-32.png",
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Vectorize",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#1d4ed8",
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
        <ServiceWorkerRegister />
        <RouteProgress />
      </body>
    </html>
  );
}
