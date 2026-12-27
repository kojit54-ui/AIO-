// 先着の段階価格（2026-12-27 田村さん「10件までは2万円。次の10件は3万円。次の10件は4万円。と刻んでいく」）。
// 2026-12-24 の「はじめの3社・3か月半額」から置き換えた。月額は税抜で 2万→3万→4万、そのあとは通常の5万円。
// Stripe の金額引きクーポンを段ごとに1つ（各10回まで）作り、お試しから始める会社に自動で付ける（launchOfferServer.ts）。
// 入口ページなどの表示は NEXT_PUBLIC_LAUNCH_OFFER=off で消せる。

import { PRICE_YEN_TAX_EXCLUDED, PRICE_YEN_TAX_INCLUDED, yen } from "./plan";

/** 1つの段の会社数 */
export const EARLY_SEATS_PER_TIER = 10;
/** 段ごとの月額（税抜） */
export const EARLY_TIERS_EX = [20_000, 30_000, 40_000] as const;
/** 先着価格が続く月数。null は「続けているあいだずっと」（2026-12-27 田村さんがカードで選択） */
export const EARLY_MONTHS: number | null = null;

const incl = (ex: number) => Math.round(ex * 1.1);

export interface EarlyTier {
  /** 0 から数えた段 */
  index: number;
  priceEx: number;
  priceIncl: number;
  /** この段が始まる会社の順番（1社目・11社目・21社目） */
  from: number;
  couponId: string;
}

export const EARLY_TIERS: EarlyTier[] = EARLY_TIERS_EX.map((ex, index) => ({
  index,
  priceEx: ex,
  priceIncl: incl(ex),
  from: index * EARLY_SEATS_PER_TIER + 1,
  couponId: `aio-early-t${index + 1}-${EARLY_MONTHS ?? "forever"}`,
}));

export const EARLY_TOTAL_SEATS = EARLY_TIERS.length * EARLY_SEATS_PER_TIER;

const man = (ex: number) => `${ex / 10_000}万円`;

/** 期間の言い方 */
export const EARLY_DURATION_LABEL = EARLY_MONTHS === null ? "解約するまで、ずっと変わりません" : `最初の${EARLY_MONTHS}か月だけです。そのあとは月額${yen(PRICE_YEN_TAX_INCLUDED)}（税込）`;

export const EARLY_TITLE = "先着の段階価格";
/** 段の並びを1行で */
export const EARLY_LADDER = EARLY_TIERS.map((t, i) => (i === 0 ? `先着${EARLY_SEATS_PER_TIER}社は月額${man(t.priceEx)}` : `${t.from}〜${t.from + EARLY_SEATS_PER_TIER - 1}社目は${man(t.priceEx)}`)).join("、") + `（税抜）。${EARLY_TOTAL_SEATS + 1}社目からは通常の${man(PRICE_YEN_TAX_EXCLUDED)}`;

/** 入口ページなどに出すか（既定は出す） */
export function launchOfferShown(raw: string | undefined = process.env.NEXT_PUBLIC_LAUNCH_OFFER): boolean {
  return raw?.trim() !== "off";
}

/** 先着価格が終わる時刻。ずっとなら null。Stripe の割引の終わりと同じ数え方 */
export function earlyUntil(startSec: number): string | null {
  if (EARLY_MONTHS === null) return null;
  const d = new Date(startSec * 1000);
  d.setUTCMonth(d.getUTCMonth() + EARLY_MONTHS);
  return d.toISOString();
}
