import { describe, expect, it } from "vitest";
import { createCheckLimiter } from "./publicCheckLimit";

describe("登録なしの無料点検の回数の上限", () => {
  it("同じ人は1時間に決まった回数まで。1時間たてばまた使える", () => {
    const allow = createCheckLimiter(3, 100);
    const t = 1_000_000;
    expect([1, 2, 3].map((i) => allow("a", t + i))).toEqual([true, true, true]);
    expect(allow("a", t + 4)).toBe(false);
    expect(allow("b", t + 5)).toBe(true);
    expect(allow("a", t + 60 * 60 * 1000 + 10)).toBe(true);
  });

  it("全体の上限を超えたら、だれも使えない", () => {
    const allow = createCheckLimiter(10, 2);
    expect(allow("a", 1)).toBe(true);
    expect(allow("b", 2)).toBe(true);
    expect(allow("c", 3)).toBe(false);
  });
});
