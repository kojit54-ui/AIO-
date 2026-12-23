import { Barlow_Semi_Condensed, Zen_Kaku_Gothic_New } from "next/font/google";

// 資料請求と資料そのものは、入口と同じ紙面（生成り・墨・角ゴシック・罫線。docs/BRAND.md）。
// 資料（/shiryo/document）は印刷してPDFにするので、ページの上下のメニューは page.tsx の側で付ける
const kaku = Zen_Kaku_Gothic_New({ weight: ["400", "500", "700", "900"], subsets: ["latin"], variable: "--font-kaku", display: "swap", preload: false });
const barlow = Barlow_Semi_Condensed({ weight: ["600", "700"], subsets: ["latin"], variable: "--font-barlow", display: "swap", preload: false });

export default function ShiryoLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${kaku.variable} ${barlow.variable} overflow-x-clip bg-paper font-[family-name:var(--font-kaku)] font-medium text-sumi`}>{children}</div>;
}
