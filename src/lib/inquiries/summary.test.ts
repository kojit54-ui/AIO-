import { describe, expect, it } from "vitest";
import { byArticle, bySource, inMonth, parseYen, summarize, todayJst, type Inquiry } from "./summary";

const q = (o: Partial<Inquiry>): Inquiry => ({ id: Math.random().toString(), receivedOn: "2026-12-10", articleId: null, channel: "phone", foundVia: null, outcome: "talking", amountYen: null, note: "", ...o });

describe("お問い合わせの記録のまとめ", () => {
  it("件数・受注・受注金額を数える（見送りや話し中の金額は足さない）", () => {
    const s = summarize([q({ outcome: "won", amountYen: 50000 }), q({ outcome: "lost", amountYen: 9999 }), q({}), q({ outcome: "won" })]);
    expect(s).toEqual({ count: 4, won: 2, wonYen: 50000, talking: 1, fromAi: 0 });
  });
  it("月で分け、記事ごとに多い順に並べる", () => {
    const list = [q({ articleId: "a" }), q({ articleId: "b", outcome: "won" }), q({ articleId: "b" }), q({ receivedOn: "2026-11-30", articleId: "a" })];
    expect(inMonth(list, "2026-12")).toHaveLength(3);
    expect(byArticle(list).map((x) => [x.articleId, x.count, x.won])).toEqual([["b", 2, 1], ["a", 2, 0]]);
  });
  it("どこで知ったかを数える。聞いていないものは内訳に出さない", () => {
    const list = [q({ foundVia: "ai", outcome: "won" }), q({ foundVia: "ai" }), q({ foundVia: "search" }), q({})];
    expect(summarize(list).fromAi).toBe(2);
    expect(bySource(list)).toEqual([{ source: "ai", count: 2, won: 1 }, { source: "search", count: 1, won: 0 }]);
  });
  it("金額の書き方をいろいろ読める", () => {
    expect(parseYen("5万")).toBe(50000);
    expect(parseYen("５００００円")).toBe(50000);
    expect(parseYen("1,200,000")).toBe(1200000);
    expect(parseYen("2.5万")).toBe(25000);
    expect(parseYen("たくさん")).toBeNull();
    expect(parseYen("")).toBeNull();
  });
  it("日本の日付で今日を出す", () => {
    expect(todayJst(new Date("2026-12-14T16:00:00Z"))).toBe("2026-12-15");
  });
});
