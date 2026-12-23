import type { Metadata } from "next";
import Analytics from "@/components/Analytics";
import "./globals.css";

export const metadata: Metadata = {
  title: "アーカイブ照会＆相場・真贋チェッカー",
  description:
    "デザイナーズ古着の品番・タグ表記から年代・シーズン・ラインを推定し、タグ整合性と相場目安をチェックする購入判断ツール（非公式）。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
