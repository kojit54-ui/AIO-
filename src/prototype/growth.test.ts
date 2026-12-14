import { describe, expect, it } from "vitest";
import {
  AIO_POINTS,
  HEARING_QUESTIONS,
  answeredCount,
  articleQuestions,
  collectedAio,
  type HearingAnswer,
  MAX_DEEP_DIVES,
  canPropose,
  computeGrowth,
  nextDeepDive,
  planFromProposal,
  resumeIndex,
  sampleProposals,
  withNewText,
} from "./growth";

const q = (id: string) => HEARING_QUESTIONS.find((x) => x.id === id)!;
const ans = (questionId: string, text: string, followUps: HearingAnswer["followUps"] = []): HearingAnswer => ({ questionId, text, followUps });

const full: Record<string, HearingAnswer> = Object.fromEntries(
  HEARING_QUESTIONS.map((x) => [x.id, ans(x.id, x.example.replace(/^例：/, ""))]),
);
// 深掘りも済ませた（飛ばした）ヒアリング
const finished: Record<string, HearingAnswer> = Object.fromEntries(
  Object.values(full).map((a) => [a.questionId, { ...a, followUps: [{ question: "深掘り", answer: "" }] }]),
);

describe("ヒアリングの深掘り", () => {
  it("短い答えには深掘りの質問を返し、詳しい答えや空の答えには返さない", () => {
    expect(nextDeepDive(q("strengths"), ans("strengths", "丁寧"))).toBe(q("strengths").deepDives[0]);
    expect(nextDeepDive(q("strengths"), ans("strengths", ""))).toBeNull();
    const rich = "一級建築士が現地調査から工事の管理まで担当する\n工事後の点検が無料で、10年続けている";
    expect(nextDeepDive(q("strengths"), ans("strengths", rich))).toBeNull();
  });

  it("深掘りは1問につき上限まで。用意した質問が無い問いでは聞かない", () => {
    const twice = ans("strengths", "丁寧", [
      { question: "a", answer: "はい" },
      { question: "b", answer: "はい" },
    ]);
    expect(twice.followUps).toHaveLength(MAX_DEEP_DIVES);
    expect(nextDeepDive(q("strengths"), twice)).toBeNull();
    expect(nextDeepDive(q("avoid"), ans("avoid", "なし"))).toBeNull();
  });

  it("答えを書き直したら前の深掘りは消し、同じ答えなら残す（顧客の画面・コタムの画面とも）", () => {
    const prev = ans("strengths", "丁寧", [{ question: "a", answer: "はい" }]);
    expect(withNewText(prev, "早い").followUps).toEqual([]);
    expect(withNewText(prev, " 丁寧 ")).toEqual({ ...prev, draft: false });
  });

  it("続きの位置は、深掘りが残っている問いも含める。飛ばした深掘りは聞き直さない", () => {
    const text = "一級建築士が現地調査から工事の管理まで担当する\n工事後の点検が無料で、10年続けている";
    const rich = Object.fromEntries(HEARING_QUESTIONS.map((x) => [x.id, ans(x.id, text)]));
    expect(resumeIndex({})).toBe(0);
    expect(resumeIndex(rich)).toBe(HEARING_QUESTIONS.length);
    const i = HEARING_QUESTIONS.findIndex((x) => x.id === "strengths");
    expect(resumeIndex({ ...rich, strengths: ans("strengths", "丁寧") })).toBe(i);
    const skipped = ans("strengths", "丁寧", [{ question: q("strengths").deepDives[0], answer: "" }]);
    expect(nextDeepDive(q("strengths"), skipped)).toBeNull();
    expect(resumeIndex({ ...rich, strengths: skipped })).toBe(HEARING_QUESTIONS.length);
    expect(resumeIndex({ ...rich, strengths: { ...ans("strengths", text), draft: true } })).toBe(i);
    expect(withNewText({ ...ans("strengths", text), draft: true }, text).draft).toBe(false);
    // 答えた数とヒアリングの点も、書きかけと深掘りの残りを数えない
    expect(answeredCount(rich)).toBe(HEARING_QUESTIONS.length);
    expect(answeredCount({ ...rich, strengths: ans("strengths", "丁寧") })).toBe(HEARING_QUESTIONS.length - 1);
    expect(answeredCount({ ...rich, strengths: { ...ans("strengths", text), draft: true } })).toBe(HEARING_QUESTIONS.length - 1);
    expect(computeGrowth({ ...rich, strengths: ans("strengths", "丁寧") }, null).points).toBe(0);
    expect(computeGrowth(rich, null).points).toBe(5);
  });

  it("深掘りに答えると、次の深掘りは答えの量を見て決める", () => {
    const once = ans("strengths", "丁寧", [{ question: q("strengths").deepDives[0], answer: "はい" }]);
    expect(nextDeepDive(q("strengths"), once)).toBe(q("strengths").deepDives[1]);
  });
});

describe("キーワードの提案", () => {
  it("必要な答えがそろうまで提案を作らない", () => {
    expect(canPropose({})).toBe(false);
    expect(canPropose(finished)).toBe(true);
    // 深掘りが残っている・書きかけの答えでは提案しない
    expect(canPropose(full)).toBe(false);
    expect(canPropose({ ...finished, area: { ...finished.area, draft: true } })).toBe(false);
  });

  it("3つの提案を作り、柱とクラスターにヒアリングの言葉を使う", () => {
    const ps = sampleProposals(full);
    expect(ps).toHaveLength(3);
    expect(ps[0].pillar.keyword).toContain("〇〇市");
    expect(ps[0].pillar.keyword).toContain("図面のない部品の作り直し");
    for (const p of ps) {
      expect(p.clusters.length).toBeGreaterThanOrEqual(3);
      expect(new Set([p.pillar.id, ...p.clusters.map((c) => c.id)]).size).toBe(p.clusters.length + 1);
    }
  });
});

describe("レベルアップ", () => {
  it("公開した記事でレベルが上がり、バッジが付く", () => {
    const plan = planFromProposal(sampleProposals(full)[0]);
    expect(computeGrowth({}, null)).toMatchObject({ level: 1, points: 0 });
    expect(computeGrowth(finished, plan)).toMatchObject({ level: 1, points: 5 });

    const one = { ...plan, rows: plan.rows.map((r, i) => (i === 1 ? { ...r, status: "published" as const } : r)) };
    const g1 = computeGrowth(finished, one);
    expect(g1).toMatchObject({ level: 2, points: 15, nextAt: 30 });
    expect(g1.badges.find((b) => b.id === "first")?.earned).toBe(true);
    expect(g1.badges.find((b) => b.id === "pillar")?.earned).toBe(false);

    const all = { ...plan, rows: plan.rows.map((r) => ({ ...r, status: "published" as const })) };
    const g2 = computeGrowth(finished, all);
    expect(g2.points).toBe(5 + 30 + 5 * 10);
    expect(g2.badges.every((b) => b.earned)).toBe(true);
  });
});

describe("AIOの材料", () => {
  it("どの質問も、何のために聞くか（AIOの材料）を持つ", () => {
    const qs = [...HEARING_QUESTIONS, ...articleQuestions({ id: "x", keyword: "k", question: "q" })];
    for (const x of qs) expect(AIO_POINTS[x.aio]).toBeDefined();
  });

  it("答えた質問の材料だけを、重ねずに数える", () => {
    expect(collectedAio(HEARING_QUESTIONS, (id) => id === "business" || id === "area" || id === "faq")).toEqual(["entity", "qa"]);
    expect(collectedAio(HEARING_QUESTIONS, () => false)).toEqual([]);
  });
});

describe("ヒアリングの進み具合と励まし", () => {
  it("深掘りに答えるたびに、バーが少しずつ進む", async () => {
    const { hearingProgress } = await import("./growth");
    const steps = [0, 1, 2, 3, 4].map((d) => hearingProgress(3, 8, d, 4));
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    expect(steps[4]).toBeLessThan(4);
    expect(hearingProgress(8, 8, 0, 4)).toBe(8);
  });

  it("答えるたびに励ましの言葉が変わり、最後の問いでは最後と伝える", async () => {
    const { hearingCheer } = await import("./growth");
    expect(hearingCheer({ remaining: 4, deepNo: 1, count: 1 })).not.toBe(hearingCheer({ remaining: 4, deepNo: 2, count: 2 }));
    expect(hearingCheer({ remaining: 1, deepNo: 0, count: 5 })).toContain("最後");
    expect(hearingCheer({ remaining: 5, deepNo: 0, count: 1 })).not.toMatch(/\d問/);
  });
});

describe("記事の質問の記入例", () => {
  it("本物の会社では、リフォーム向けでない記入例を使う", async () => {
    const { articleQuestions } = await import("./growth");
    const row = { keyword: "印刷会社 ブランディング", question: "", kind: "pillar" } as never;
    expect(articleQuestions(row)[0].example).toContain("脱衣所");
    const generic = articleQuestions(row, { generic: true });
    expect(generic.map((q) => q.example).join("")).not.toMatch(/脱衣所|住まい|お風呂/);
    expect(generic.every((q) => q.example.startsWith("例："))).toBe(true);
  });
});
