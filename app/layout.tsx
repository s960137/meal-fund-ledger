import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "餐費帳本",
  description: "內部餐費加值、扣款、餘額與低餘額聯絡管理。",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
