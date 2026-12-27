import { describe, expect, it } from "vitest";
import { EARLY_LADDER, EARLY_MONTHS, EARLY_TIERS, EARLY_TOTAL_SEATS, earlyUntil, launchOfferShown } from "./launchOffer";
import { pickTier, seatsLeftOf } from "./launchOfferServer";
import { billingView, chargeAt, confirmRows } from "./plan";
import { renderTrialReminder } from "./reminder";
import { LEGAL_DOCS } from "../legal";

const NOW = Date.UTC(2026, 11, 27, 3, 0, 0); // 2026-12-27 12:00 JST

describe("先着の段階価格（2026-12-27 田村さん決定）", () => {
  it("10社ずつ 2万・3万・4万円（税抜）、税込は 22,000・33,000・44,000円", () => {
    expect(EARLY_TIERS.map((t) => t.priceEx)).toEqual([20_000, 30_000, 40_000]);
    expect(EARLY_TIERS.map((t) => t.priceIncl)).toEqual([22_000, 33_000, 44_000]);
    expect(EARLY_TIERS.map((t) => t.from)).toEqual([1, 11, 21]);
    expect(EARLY_TOTAL_SEATS).toBe(30);
    expect(EARLY_LADDER).toContain("31社目からは通常の5万円");
  });

  it("続けているあいだずっとその値段（期限なし）", () => {
    expect(EARLY_MONTHS).toBeNull();
    expect(earlyUntil(NOW / 1000)).toBeNull();
  });

  it("席の残りはクーポンの使用回数から数え、無効なら0", () => {
    expect(seatsLeftOf(null)).toBe(10);
    expect(seatsLeftOf({ id: "x", valid: true, times_redeemed: 4, max_redemptions: 10 })).toBe(6);
    expect(seatsLeftOf({ id: "x", valid: false, times_redeemed: 0, max_redemptions: 10 })).toBe(0);
  });

  it("前の段が埋まったら次の段、全部埋まったら通常の値段", () => {
    expect(pickTier([3])?.tier.priceEx).toBe(20_000);
    expect(pickTier([0, 10])?.tier.priceEx).toBe(30_000);
    expect(pickTier([0, 0, 1])).toEqual({ tier: EARLY_TIERS[2], seatsLeft: 1 });
    expect(pickTier([0, 0, 0])).toBeNull();
  });

  it("NEXT_PUBLIC_LAUNCH_OFFER=off で出さない", () => {
    expect(launchOfferShown(undefined)).toBe(true);
    expect(launchOfferShown("off")).toBe(false);
  });

  it("最終確認：初回も毎月も段の値段で、ずっと続くと書く", () => {
    const rows = Object.fromEntries(confirmRows(NOW, true, 22_000, "解約するまで、この値段のままです"));
    expect(rows["初回の請求"]).toContain("22,000円");
    expect(rows["毎月の請求"]).toContain("22,000円");
    expect(rows["毎月の請求"]).toContain("この値段のまま");
    expect(rows["解約の締め切り"]).toBeTruthy();
  });

  it("お試しを使い終えた会社には付けない", () => {
    const rows = Object.fromEntries(confirmRows(NOW, false, 22_000));
    expect(rows["初回の請求"]).toContain("55,000円");
  });

  it("請求額：段の値段は期限なしで続き、段がなければ通常", () => {
    const far = new Date(NOW + 800 * 24 * 3600_000).toISOString();
    expect(chargeAt(far, null, 33_000)).toBe(33_000);
    expect(chargeAt(far, null, null)).toBe(55_000);
    expect(chargeAt(far, new Date(NOW).toISOString(), 33_000)).toBe(55_000);
  });

  it("マイページと請求前日のメールも段の金額を出す", () => {
    const trialEnd = new Date(NOW + 7 * 24 * 3600_000).toISOString();
    const v = billingView({ status: "trialing", trialEnd, currentPeriodEnd: trialEnd, cancelAtPeriodEnd: false, trialUsed: true, hasCustomer: true, earlyPriceYen: 22_000 });
    expect(v.detail).toContain("22,000円");
    const mail = renderTrialReminder({ orgName: "テスト", trialEndMs: new Date(trialEnd).getTime(), appUrl: "https://aio-erabare.jp", earlyPriceYen: 22_000 });
    expect(mail.text).toContain("22,000円");
    const plain = renderTrialReminder({ orgName: "テスト", trialEndMs: new Date(trialEnd).getTime(), appUrl: "https://aio-erabare.jp" });
    expect(plain.text).toContain("55,000円");
  });

  it("特商法の表記に段の値段を書き、古い半額の特典は残さない", () => {
    const all = JSON.stringify(LEGAL_DOCS);
    expect(all).toContain("先着の段階価格");
    expect(all).not.toContain("27,500");
  });
});
