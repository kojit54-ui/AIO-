// 2026-12-13 お客様役で記事を1本通したレビューで見つかった「手が止まる所」の再発を防ぐテスト
import { describe, expect, it } from "vitest";
import { AIO_CHECK_LIST, ensureQuestions, keepAnswered } from "@/lib/aioCheck";
import { buildFollowUpPrompt, FOLLOWUP_SYSTEM_PROMPT, PROPOSAL_SYSTEM_PROMPT } from "@/lib/ai/growthPrompts";
import { AIO_CHECK_SYSTEM_PROMPT, buildAioCheckPrompt } from "@/lib/ai/aioCheckPrompt";
import { HEARING_QUESTIONS, answersNewerThan, articleQuestions, hearingCarry, type HearingAnswer } from "@/prototype/growth";
import { SERVICE_TIPS } from "@/lib/tips";
import type { AioCheckItem } from "@/types/domain";

const items = (ng: string[]): AioCheckItem[] => AIO_CHECK_LIST.map((c) => ({ key: c.key, ok: !ng.includes(c.key), note: "" }));

describe("点数の上げ方が行き止まりにならない", () => {
  it("足りない項目には、AIが質問を作らなくても必ず質問がつく（数字の確かさは除く）", () => {
    const qs = ensureQuestions(items(["proof", "trust", "action", "facts"]), [{ id: "x", key: "action", text: "連絡先は？", example: "" }]);
    expect(qs.map((q) => q.key).sort()).toEqual(["action", "proof", "trust"]);
    expect(qs.map((q) => q.id)).toEqual(["aq1", "aq2", "aq3"]);
    expect(qs.find((q) => q.key === "action")?.text).toBe("連絡先は？");
  });
  it("答えを書き込んだ版をもう一度チェックしても、答えた項目は足りないに戻らない", () => {
    const kept = keepAnswered(items(["action", "proof"]), new Set(["action"] as const));
    expect(kept.find((i) => i.key === "action")?.ok).toBe(true);
    expect(kept.find((i) => i.key === "proof")?.ok).toBe(false);
  });
  it("チェックの指示に、足りない項目すべてに質問を作ること・前の答えを引き継ぐことが入っている", () => {
    expect(AIO_CHECK_SYSTEM_PROMPT).toContain("facts 以外すべてに質問を1つずつ");
    expect(buildAioCheckPrompt({} as never, { title: "t", body: [] }, 0, [{ question: "連絡先", answer: "電話" }])).toContain("previous_answers");
  });
});

describe("同じことを何度も聞かない", () => {
  it("値段と日数は「売りたい商品やサービス」だけが受け持つ", () => {
    const withPrice = HEARING_QUESTIONS.filter((q) => /価格|値段|日数/.test(q.focus ?? ""));
    expect(withPrice.map((q) => q.id)).toEqual(["services"]);
    expect(FOLLOWUP_SYSTEM_PROMPT).toContain("ほかの質問では聞かないでください");
  });
  it("深掘りにはほかの質問の答えを渡す", () => {
    const p = buildFollowUpPrompt({ question: "q", aio: "experience", answer: "a", followUps: [], focus: "f", otherAnswers: [{ question: "売りたいもの", answer: "1個8,000円から" }] });
    expect(p).toContain("other_answers");
    expect(p).toContain("1個8,000円から");
  });
  it("会社のことで答えた値段・日数・事例・問い合わせ先を、記事の質問で使える", () => {
    const answers: Record<string, HearingAnswer> = {
      services: { questionId: "services", text: "図面のない部品", followUps: [{ question: "値段は？", answer: "1個8,000円から、3日" }] },
      strengths: { questionId: "strengths", text: "精度", followUps: [{ question: "事例は？", answer: "去年、止まったラインの部品を2日で" }] },
      contact: { questionId: "contact", text: "電話 000-000-0000", followUps: [] },
    };
    expect(hearingCarry("a7", answers)?.text).toContain("1個8,000円から");
    expect(hearingCarry("a1", answers)?.text).toBe("去年、止まったラインの部品を2日で");
    expect(hearingCarry("a5", answers)?.text).toContain("000-000-0000");
    expect(hearingCarry("a4", answers)).toBeNull();
    const fromCustomers: Record<string, HearingAnswer> = {
      customers: { questionId: "customers", text: "保全担当", followUps: [{ question: "頼む前の心配は？", answer: "1個でいいか" }, { question: "印象に残っている相談を1つ教えてください", answer: "包装機の軸が折れた" }] },
    };
    expect(hearingCarry("a1", fromCustomers)?.text).toBe("包装機の軸が折れた");
  });
  it("問い合わせ先を会社のことで聞く", () => {
    expect(HEARING_QUESTIONS.some((q) => q.id === "contact")).toBe(true);
  });
});

describe("答え直したら、記事のセットを作り直す", () => {
  const a = (updatedAt: string, id = "business"): Record<string, HearingAnswer> => ({ [id]: { questionId: id, text: "x", followUps: [], updatedAt } });
  it("おすすめのあとに答えが変わったら古い（1分の幅を見る）", () => {
    expect(answersNewerThan(a("2026-12-13T10:05:00Z"), "2026-12-13T10:00:00Z")).toBe(true);
    expect(answersNewerThan(a("2026-12-13T10:00:30Z"), "2026-12-13T10:00:00Z")).toBe(false);
  });
  it("問い合わせ先だけを変えても、選び直しはすすめない", () => {
    expect(answersNewerThan(a("2026-12-13T10:05:00Z", "contact"), "2026-12-13T10:00:00Z")).toBe(false);
  });
  it("おすすめの説明は短く、答えていない実績を書かない", () => {
    expect(PROPOSAL_SYSTEM_PROMPT).toContain("120字以内");
    expect(PROPOSAL_SYSTEM_PROMPT).toContain("答えていない話");
  });
});

describe("言葉と例", () => {
  it("会社のことの例文は製造業の例（住宅リフォームの例を出さない）", () => {
    const all = HEARING_QUESTIONS.map((q) => q.example).join("\n");
    expect(all).not.toMatch(/リフォーム|内窓|一級建築士|ご夫婦|脱衣所/);
    const article = articleQuestions({ id: "k", keyword: "図面なし 部品", question: "" }, { generic: true }).map((q) => q.example).join("\n");
    expect(article).not.toMatch(/内窓|脱衣所|ご夫婦/);
  });
  it("待ち画面の説明に、入れ替えたAIの名前を書かない（古くならないように）", () => {
    expect(SERVICE_TIPS.map((t) => t.body).join("\n")).not.toMatch(/ChatGPT|Claude|Gemini|コタム/);
  });
  it("AIOのチェックの例も製造業の例", () => {
    expect(AIO_CHECK_LIST.map((c) => c.example).join("\n")).not.toMatch(/脱衣所|内窓|一級建築士|お風呂/);
  });
});
