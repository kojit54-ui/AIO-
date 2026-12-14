import { describe, expect, it } from "vitest";
import { MFG_DOMESTIC, mfgDatabaseView } from "./index";
import { MFG_HISTORY } from "./history";

describe("製造業データベース（お客様の画面）", () => {
  it("増え方のいちばん新しい件数が、いまの知識表の件数とそろっている（足したら history.ts に1行足す）", () => {
    expect(MFG_HISTORY[0].domestic).toBe(MFG_DOMESTIC.length);
    for (let i = 1; i < MFG_HISTORY.length; i++) {
      expect(MFG_HISTORY[i - 1].date > MFG_HISTORY[i].date).toBe(true);
      expect(MFG_HISTORY[i - 1].domestic).toBeGreaterThanOrEqual(MFG_HISTORY[i].domestic);
    }
  });
  it("製造業の会社には業種の件数と例を、そうでなければ出さない。30日の増加を出す", () => {
    const v = mfgDatabaseView("長野県で板金加工（レーザー・曲げ・溶接）", "2026-12-14", MFG_HISTORY);
    expect(v.total).toBe(MFG_DOMESTIC.length);
    expect(v.mine?.industries).toContain("板金");
    expect(v.mine!.count).toBeGreaterThan(0);
    expect(v.mine!.examples.length).toBeGreaterThan(0);
    expect(v.addedLast30).toBe(MFG_HISTORY[0].domestic - MFG_HISTORY.find((h) => h.date <= "2026-11-14")!.domestic);
    expect(mfgDatabaseView("飲食店", "2026-12-14", MFG_HISTORY).mine).toBeNull();
  });
});
