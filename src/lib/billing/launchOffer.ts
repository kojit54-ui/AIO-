// はじめの3社の特典（2026-12-24 田村さん決定）：最初の3か月は月額を半額にする。そのかわり、事例として紹介させてもらう。
// Stripe のクーポン（3回まで使える・3か月・50%引き）で割り引く（launchOfferServer.ts）。席が埋まったら自動で出さなくなる。
// 入口ページの表示は NEXT_PUBLIC_LAUNCH_OFFER=off で消せる（席が埋まったあと・やめるとき）。

import { PRICE_YEN_TAX_INCLUDED, yen } from "./plan";

export const LAUNCH_OFFER_SEATS = 3;
export const LAUNCH_OFFER_MONTHS = 3;
export const LAUNCH_OFFER_PERCENT = 50;
/** 特典のあいだの月額（税込） */
export const LAUNCH_OFFER_PRICE_YEN = Math.round((PRICE_YEN_TAX_INCLUDED * (100 - LAUNCH_OFFER_PERCENT)) / 100);
export const LAUNCH_OFFER_COUPON_ID = "aio-launch-first3-half3";

export const LAUNCH_OFFER_TITLE = `はじめの${LAUNCH_OFFER_SEATS}社の特典`;
export const LAUNCH_OFFER_SUMMARY = `最初の${LAUNCH_OFFER_MONTHS}か月は月額${yen(LAUNCH_OFFER_PRICE_YEN)}（税込）。${LAUNCH_OFFER_MONTHS + 1}か月目から${yen(PRICE_YEN_TAX_INCLUDED)}（税込）`;
export const LAUNCH_OFFER_CONDITION = "かわりに、御社の取り組みを事例として紹介させてください（紹介の文は、公開の前に必ず御社に確かめていただきます）";

/** 入口ページなどに特典を出すか（既定は出す） */
export function launchOfferShown(raw: string | undefined = process.env.NEXT_PUBLIC_LAUNCH_OFFER): boolean {
  return raw?.trim() !== "off";
}

/** 特典が終わる時刻（申し込んだ時から3か月）。Stripe の割引の終わりと同じ数え方 */
export function launchOfferUntil(startSec: number): string {
  const d = new Date(startSec * 1000);
  d.setUTCMonth(d.getUTCMonth() + LAUNCH_OFFER_MONTHS);
  return d.toISOString();
}
