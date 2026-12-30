import { describe, expect, it } from "vitest";
import { COLUMNS } from "./column";
import { QUALITY_GATE_FROM, TOO_SIMILAR, claimNumbers, egovLawApiUrl, kanjiNumbersToDigits, linkState, numberHasBasis, similarColumns, similarity, tooSimilar } from "./columnQuality";

// 読みものの質の関門（docs/COLUMN_BACKLOG.md「公開前の関門」）。2026-12-29 田村さん「クオリティアップに尽力、Google検索から弾かれないように」
describe("読みものの公開前の関門（機械で見るところ）", () => {
  it("根拠の要る数字だけを拾う。数え方と日付は拾わない", () => {
    expect(claimNumbers("問い合わせの約30%が、3日以内に返事を求めています")).toEqual(["約30%", "3日"]);
    expect(claimNumbers("確かめる3つのことと、2か所の見直し")).toEqual([]);
    expect(claimNumbers("2026年12月9日に更新された案内と、2026年の計画")).toEqual([]);
    expect(claimNumbers("月額50,000円で、毎月10本まで")).toEqual(["50,000円", "10本"]);
  });

  it("数字は、根拠の文章に同じ数字があるときだけ通る", () => {
    expect(numberHasBasis("50,000円", "月額50,000円（税抜）")).toBe(true);
    expect(numberHasBasis("約30%", "回答者の30％が")).toBe(true);
    expect(numberHasBasis("約30%", "回答者の300人が")).toBe(false);
    expect(numberHasBasis("3〜5日", "3日から5日")).toBe(true);
  });

  it("e-Gov の条文ページは法令APIから読み、条文の漢数字を算用数字にして突き合わせる", () => {
    expect(egovLawApiUrl("https://laws.e-gov.go.jp/law/331AC0000000120")).toBe("https://laws.e-gov.go.jp/api/1/lawdata/331AC0000000120");
    expect(egovLawApiUrl("https://www.jftc.go.jp/")).toBeNull();
    expect(kanjiNumbersToDigits("起算して、六十日の期間内")).toBe("起算して、60日の期間内");
    expect(kanjiNumbersToDigits("百二十日と十日と三千五百")).toBe("120日と10日と3500");
    expect(kanjiNumbersToDigits("一方的に、一部を、三日")).toBe("一方的に、一部を、3日");
    expect(numberHasBasis("60日", kanjiNumbersToDigits("六十日の期間内"))).toBe(true);
  });

  it("404・つながらないは切れたリンク。ロボットを断る所の403は要確認", () => {
    expect(linkState("https://example.com/a", 200)).toBe("ok");
    expect(linkState("https://example.com/a", 404)).toBe("broken");
    expect(linkState("https://example.com/a", null)).toBe("broken");
    expect(linkState("https://example.com/a", 403)).toBe("broken");
    expect(linkState("https://www.jftc.go.jp/x", 403)).toBe("blocked");
  });

  it("同じ文章はいちばん似ていて、関係のない文章は似ていない", () => {
    expect(similarity("見積もりの依頼に早く答える", "見積もりの依頼に早く答える")).toBe(1);
    expect(similarity("見積もりの依頼に早く答える", "工場見学の申し込み方")).toBeLessThan(0.05);
  });

  it("いまある記事どうしは、似すぎの線を超えない（線を下げすぎていないことの確かめ）", () => {
    for (const c of COLUMNS) expect(tooSimilar(c, COLUMNS), c.slug).toEqual([]);
  });

  it("ほかの記事をなぞった記事は、似すぎで止まる", () => {
    const base = COLUMNS[COLUMNS.length - 1];
    const copy = { ...base, slug: "copy-test", title: base.title.replace(/？/, "とは？") };
    const hit = similarColumns(copy, COLUMNS)[0];
    expect(hit.slug).toBe(base.slug);
    expect(hit.core).toBeGreaterThanOrEqual(TOO_SIMILAR.core);
  });

  it(`${QUALITY_GATE_FROM} からの記事は、ほかのサイトに無い中身を1つ書いている`, () => {
    for (const c of COLUMNS.filter((x) => x.published >= QUALITY_GATE_FROM)) {
      expect((c.unique ?? "").trim().length, `${c.slug} に unique（ほかのサイトに無い中身）がない`).toBeGreaterThanOrEqual(20);
    }
  });

  it("中身を直さずに日付だけ新しくしない：updated を変えたら、同じ日の直した記録がある", () => {
    for (const c of COLUMNS) {
      if (c.updated === c.published || c.updated < QUALITY_GATE_FROM) continue;
      const rec = (c.revisions ?? []).find((r) => r.date === c.updated);
      expect(rec, `${c.slug} の updated（${c.updated}）に直した記録（revisions）がない`).toBeTruthy();
      expect(rec?.what.trim().length ?? 0, `${c.slug} の直した記録が短すぎる`).toBeGreaterThanOrEqual(10);
    }
    for (const c of COLUMNS) for (const r of c.revisions ?? []) {
      expect(r.date >= c.published && r.date <= c.updated, `${c.slug} の直した記録の日付が公開日〜更新日の外`).toBe(true);
    }
  });
});
