import type { Metadata } from "next";
import { Barlow_Semi_Condensed, Zen_Kaku_Gothic_New } from "next/font/google";
import { INDEX_ROBOTS } from "@/lib/publicPages";
import { SERVICE_NAME } from "@/lib/brand";
import { newestColumns } from "@/lib/column";
import { mfgShowcase } from "@/lib/manufacturing";
import { Welcome } from "./Welcome";

// 見出しと紙面はブランドと同じ書体（docs/BRAND.md）。案内役の画面の見本は丸ゴシック（layout.tsx で読み込み済み）
const kaku = Zen_Kaku_Gothic_New({ weight: ["400", "500", "700", "900"], subsets: ["latin"], variable: "--font-kaku", display: "swap", preload: false });
const barlow = Barlow_Semi_Condensed({ weight: ["600", "700"], subsets: ["latin"], variable: "--font-barlow", display: "swap", preload: false });

export const metadata: Metadata = {
  robots: INDEX_ROBOTS,
  title: `「この加工、御社に相談できますか？」その腕が届くホームページへ｜${SERVICE_NAME}`,
  description: "製造業の一人親方〜30人の会社へ。文章は書かなくて大丈夫。仕事の話に答えるだけで、AIにも発注を考える人にも伝わる記事が毎月たまります。記事の書き出しとホームページの点検は、登録なし・無料で試せます。",
};

// 新しく出た読みものを、作り直しなしで1時間以内に入口へ出す（入口からのリンクで早く見つけてもらう）
export const revalidate = 3600;

/** データベースの件数の「いつ時点か」（日本時間の年と月） */
function asOfLabel(): string {
  const [y, m] = new Date().toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric" }).split("/");
  return `${y}年${m}月`;
}

/** 入口のページ（サービスのご紹介）。ログインしなくても見られる */
export default function WelcomePage() {
  return (
    <div className={`${kaku.variable} ${barlow.variable}`}>
      <Welcome makers={mfgShowcase()} columns={newestColumns().slice(0, 3)} asOf={asOfLabel()} />
    </div>
  );
}
