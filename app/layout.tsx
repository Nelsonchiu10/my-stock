import type { Metadata } from "next";
import { Geist, Noto_Sans_TC } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// 中文字型依實際用到的字分段下載，不預先載入
const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-sans-tc",
  preload: false,
});

export const metadata: Metadata = {
  title: "我的股票摘要站",
  description: "台股即時股價、籌碼與新聞儀表板",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${geistSans.variable} ${notoSansTC.variable} antialiased`}
    >
      <body className="font-sans">{children}</body>
    </html>
  );
}
