// 先着の段階価格の、Stripe とやりとりする部分（サーバーだけで使う）。段と言葉は launchOffer.ts。

import { EARLY_MONTHS, EARLY_SEATS_PER_TIER, EARLY_TIERS, type EarlyTier, launchOfferShown } from "./launchOffer";
import { PRICE_YEN_TAX_INCLUDED } from "./plan";
import { StripeError, stripe } from "./stripe";

export interface StripeCoupon {
  id: string;
  valid: boolean;
  times_redeemed: number;
  max_redemptions: number | null;
}

async function getCoupon(id: string): Promise<StripeCoupon | null> {
  try {
    return await stripe<StripeCoupon>("GET", `/coupons/${id}`);
  } catch (e) {
    if (e instanceof StripeError && e.status === 404) return null;
    throw e;
  }
}

export function seatsLeftOf(c: StripeCoupon | null): number {
  if (!c) return EARLY_SEATS_PER_TIER;
  if (!c.valid) return 0;
  return Math.max(0, (c.max_redemptions ?? EARLY_SEATS_PER_TIER) - c.times_redeemed);
}

/** 段ごとの残りから、いまの段を選ぶ（前の段が埋まったら次へ）。全部埋まっていれば null */
export function pickTier(seats: number[]): { tier: EarlyTier; seatsLeft: number } | null {
  const i = seats.findIndex((s) => s > 0);
  return i < 0 ? null : { tier: EARLY_TIERS[i], seatsLeft: seats[i] };
}

/** いまの段と残り。読めないときは null（そのときは出さない） */
export async function currentEarlyTier(): Promise<{ tier: EarlyTier; seatsLeft: number } | null> {
  if (!launchOfferShown()) return null;
  try {
    const seats: number[] = [];
    for (const t of EARLY_TIERS) {
      const left = seatsLeftOf(await getCoupon(t.couponId));
      seats.push(left);
      if (left > 0) break;
    }
    return pickTier(seats);
  } catch {
    return null;
  }
}

/** いまの段のクーポン（無ければ作る）。全部埋まっていれば null */
export async function ensureEarlyCoupon(): Promise<{ couponId: string; tier: EarlyTier } | null> {
  const cur = await currentEarlyTier();
  if (!cur) return null;
  const t = cur.tier;
  const found = await getCoupon(t.couponId);
  if (!found) {
    await stripe<StripeCoupon>(
      "POST",
      "/coupons",
      {
        id: t.couponId,
        name: `先着価格 ${t.from}〜${t.from + EARLY_SEATS_PER_TIER - 1}社目（月額${t.priceEx.toLocaleString("ja-JP")}円・税抜）`,
        amount_off: PRICE_YEN_TAX_INCLUDED - t.priceIncl,
        currency: "jpy",
        ...(EARLY_MONTHS === null ? { duration: "forever" } : { duration: "repeating", duration_in_months: EARLY_MONTHS }),
        max_redemptions: EARLY_SEATS_PER_TIER,
        metadata: { app: "aio-erabare", early_tier: String(t.index + 1), early_price_incl: String(t.priceIncl) },
      },
      { idempotencyKey: `coupon-${t.couponId}` },
    );
  }
  return { couponId: t.couponId, tier: t };
}
