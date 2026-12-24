// はじめの3社の特典の、Stripe とやりとりする部分（サーバーだけで使う）。条件と言葉は launchOffer.ts。

import { LAUNCH_OFFER_COUPON_ID, LAUNCH_OFFER_MONTHS, LAUNCH_OFFER_PERCENT, LAUNCH_OFFER_SEATS, LAUNCH_OFFER_TITLE, launchOfferShown } from "./launchOffer";
import { StripeError, stripe } from "./stripe";

export interface StripeCoupon {
  id: string;
  valid: boolean;
  times_redeemed: number;
  max_redemptions: number | null;
}

async function getCoupon(): Promise<StripeCoupon | null> {
  try {
    return await stripe<StripeCoupon>("GET", `/coupons/${LAUNCH_OFFER_COUPON_ID}`);
  } catch (e) {
    if (e instanceof StripeError && e.status === 404) return null;
    throw e;
  }
}

export function seatsLeftOf(c: StripeCoupon | null): number {
  if (!c) return LAUNCH_OFFER_SEATS;
  if (!c.valid) return 0;
  return Math.max(0, (c.max_redemptions ?? LAUNCH_OFFER_SEATS) - c.times_redeemed);
}

/** 残りの席の数。読めないときは null（そのときは特典を出さない） */
export async function launchOfferSeatsLeft(): Promise<number | null> {
  if (!launchOfferShown()) return 0;
  try {
    return seatsLeftOf(await getCoupon());
  } catch {
    return null;
  }
}

/** 使えるクーポンのID。無ければ作る。席が埋まっていれば null */
export async function ensureLaunchCoupon(): Promise<string | null> {
  if (!launchOfferShown()) return null;
  let c = await getCoupon();
  if (!c) {
    c = await stripe<StripeCoupon>(
      "POST",
      "/coupons",
      {
        id: LAUNCH_OFFER_COUPON_ID,
        name: `${LAUNCH_OFFER_TITLE}（${LAUNCH_OFFER_MONTHS}か月半額）`,
        percent_off: LAUNCH_OFFER_PERCENT,
        duration: "repeating",
        duration_in_months: LAUNCH_OFFER_MONTHS,
        max_redemptions: LAUNCH_OFFER_SEATS,
        metadata: { app: "aio-erabare" },
      },
      { idempotencyKey: `coupon-${LAUNCH_OFFER_COUPON_ID}` },
    );
  }
  return seatsLeftOf(c) > 0 ? c.id : null;
}
