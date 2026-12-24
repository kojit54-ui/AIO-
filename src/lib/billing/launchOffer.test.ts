import { describe, expect, it } from "vitest";
import { LAUNCH_OFFER_PRICE_YEN, launchOfferShown, launchOfferUntil } from "./launchOffer";
import { seatsLeftOf } from "./launchOfferServer";
import { billingView, chargeAt, confirmRows } from "./plan";
import { renderTrialReminder } from "./reminder";

const NOW = Date.UTC(2026, 11, 24, 3, 0, 0); // 2026-12-24 12:00 JST

describe("はじめの3社の特典（2026-12-24 田村さん決定）", () => {
  it("特典の月額は半額の27,500円", () => {
    expect(LAUNCH_OFFER_PRICE_YEN).toBe(27_500);
  });

  it("席の残りはクーポンの使用回数から数え、無効なら0", () => {
    expect(seatsLeftOf(null)).toBe(3);
    expect(seatsLeftOf({ id: "x", valid: true, times_redeemed: 1, max_redemptions: 3 })).toBe(2);
    expect(seatsLeftOf({ id: "x", valid: true, times_redeemed: 3, max_redemptions: 3 })).toBe(0);
    expect(seatsLeftOf({ id: "x", valid: false, times_redeemed: 0, max_redemptions: 3 })).toBe(0);
  });

  it("NEXT_PUBLIC_LAUNCH_OFFER=off で出さない", () => {
    expect(launchOfferShown(undefined)).toBe(true);
    expect(launchOfferShown("off")).toBe(false);
  });

  it("最終確認：特典を選ぶと初回と2・3回目が半額、4回目から通常と書く", () => {
    const rows = Object.fromEntries(confirmRows(NOW, true, true));
    expect(rows["初回の請求"]).toContain("27,500円");
    expect(rows["毎月の請求"]).toContain("2回目・3回目は 27,500円");
    expect(rows["毎月の請求"]).toContain("4回目から 55,000円");
    expect(rows["解約の締め切り"]).toBeTruthy();
  });

  it("お試しを使い終えた会社には特典を付けない", () => {
    const rows = Object.fromEntries(confirmRows(NOW, false, true));
    expect(rows["初回の請求"]).toContain("55,000円");
  });

  it("申し込みから3か月のあいだの請求だけ半額（請求3回分）", () => {
    const until = launchOfferUntil(NOW / 1000);
    const day = 24 * 3600_000;
    expect(chargeAt(new Date(NOW + 7 * day).toISOString(), until)).toBe(27_500);
    expect(chargeAt(new Date(NOW + 7 * day + 61 * day).toISOString(), until)).toBe(27_500);
    expect(chargeAt(new Date(NOW + 7 * day + 92 * day).toISOString(), until)).toBe(55_000);
    expect(chargeAt(new Date(NOW).toISOString(), null)).toBe(55_000);
  });

  it("マイページと請求前日のメールも特典の金額を出す", () => {
    const until = launchOfferUntil(NOW / 1000);
    const trialEnd = new Date(NOW + 7 * 24 * 3600_000).toISOString();
    const v = billingView({ status: "trialing", trialEnd, currentPeriodEnd: trialEnd, cancelAtPeriodEnd: false, trialUsed: true, hasCustomer: true, launchOfferUntil: until });
    expect(v.detail).toContain("27,500円");
    const mail = renderTrialReminder({ orgName: "テスト", trialEndMs: new Date(trialEnd).getTime(), appUrl: "https://aio-erabare.jp", launchOfferUntil: until });
    expect(mail.text).toContain("27,500円");
    const plain = renderTrialReminder({ orgName: "テスト", trialEndMs: new Date(trialEnd).getTime(), appUrl: "https://aio-erabare.jp" });
    expect(plain.text).toContain("55,000円");
  });
});
