import type { Metadata } from "next";
import "@app/ui/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Vectorize",
    template: "%s · Vectorize",
  },
  description: "Calm, document-first issue tracking and knowledge base.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
