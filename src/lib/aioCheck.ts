// AIOのチェック。人（コタム）の確認の代わりに、AIが記事を点検して足りない所を聞き返す（docs/DECISIONS.md 2026-11-02）。
// 見る項目は画面の「こんなチェックをします」、AIへの指示（src/lib/ai/aioCheckPrompt.ts）、試作のサンプルで同じものを使う。

import { AIO_POINTS } from "@/lib/aio";
import { CHOSEN_STAGES, type ChosenStage } from "@/lib/brand";
import type { AioCheck, AioCheckItem, AioCheckKey, AioCheckQuestion, AioPoint, Answer, Block, CompanyProfile, FactCheck } from "@/types/domain";

// AIOの材料ごとの聞き返し（試作のサンプルと、AIが質問を作れなかったときの控え）
const ASK: Record<AioPoint, { ask: string; example: string }> = {
  experience: { ask: "このご相談で、お客様が一番困っていたことは何でしたか", example: "例：機械の部品が壊れたが、メーカーにもう在庫が無く、図面も残っていなかった" },
  numbers: { ask: "費用・日数・件数など、分かる数字を1つ教えてください", example: "例：1個から受けている。届くまでは、ふつう1週間ほど" },
  entity: { ask: "どの地域のお客様からのご相談でしたか", example: "例：となりの市の工場から。部品を送ってもらった" },
  qa: { ask: "お客様からよく聞かれる質問と、そのときの答えを1つ教えてください", example: "例：「図面がなくても頼める？」→「現物があれば測って作れます」" },
  comparison: { ask: "ほかの頼み先や方法と比べて、選ばれる理由は何ですか", example: "例：大きな会社では受けない1個だけの注文でも、同じ職人が最後まで担当する" },
  expertise: { ask: "プロとして、よくある誤解や注意点を1つ教えてください", example: "例：材料を変えると、同じ形でも強さや削りやすさが変わる" },
  feeling: { ask: "お客様が喜んでくれた言葉や、この仕事で大切にしたことを教えてください", example: "例：「これで機械がまた動く」と言われた。止まった現場の焦りが分かるので、急ぎを優先した" },
  action: { ask: "読んだ人に、次に何をしてほしいですか（電話・フォームなど、連絡のしかたも）", example: "例：部品の写真と大きさを、フォームか電話で送ってほしい" },
  trust: { ask: "書いた内容の裏付けになること（資格・年数・お客様の声など）はありますか", example: "例：創業40年、技能検定1級の職人が2名" },
};

/**
 * チェックする項目。上から画面に並べる。
 * stage＝おもに効く段階。画面では「AIに選ばれる」「お客様に選ばれる」の2つに分けて見せる（src/lib/brand.ts）
 */
export const AIO_CHECK_LIST: { key: AioCheckKey; stage: ChosenStage; label: string; what: string; ask: string; example: string }[] = [
  ...(Object.keys(AIO_POINTS) as AioPoint[]).map((k) => ({
    key: k,
    stage: AIO_POINTS[k].stage,
    label: AIO_POINTS[k].label,
    what: AIO_POINTS[k].stage === "ai" ? AIO_POINTS[k].why : AIO_POINTS[k].people,
    ...ASK[k],
  })),
  {
    // 2026-11-07 CVRの資料（docs/AIO.md「選ばれる決め手」）。AIに紹介されて来た人は、ほとんど決めて最後の確認に来る
    key: "proof",
    stage: "people",
    label: "強みと、そう言える理由",
    what: "誰に向けた強みか、なぜそう言えるか（根拠）、数字が書かれているか。「丁寧な対応」「豊富な実績」のような、どの会社にも書ける言葉だけになっていないか。AIに紹介されて来た人は、ここを読んで頼むかを決めます。",
    ask: "このお客様に、ほかの会社ではなく選ばれる理由は何ですか。そう言える理由や数字も教えてください",
    example: "例：同じ職人が測るところから仕上げまで担当するので、作り直しが少ない。この10年で約300点",
  },
  {
    key: "facts",
    stage: "people",
    label: "数字・実績の確かさ",
    what: "価格・期間・件数・実績が、実際の話どおりか。間違った数字はAIにも読む人にも信頼を失います。",
    ask: "記事の中の数字や実績で、確かめておきたいものはありますか。正しい数字を教えてください",
    example: "例：費用は8,000円ではなく、9,000円からでした",
  },
  {
    key: "words",
    stage: "people",
    label: "使ってほしくない言葉",
    what: "会社で決めた「使わない言葉」や、根拠を示せない言い切り（業界最安・絶対に など）が入っていないか。",
    ask: "言い切りすぎている所を、実際の言い方に直すとどうなりますか",
    example: "例：「どんな部品でも作れます」→「現物があれば、多くの部品は測って作れます」",
  },
  {
    key: "ai_tone",
    stage: "people",
    label: "AIっぽさ",
    what: "どこかで見たような決まり文句や、中身のないまとめになっていないか。その会社の人の言葉で書かれているか。人柄が伝わる文は、読んだお客様に選ばれる理由になります。",
    ask: "お客様にいつも話している言い方で、ひとこと添えるなら何と言いますか",
    example: "例：「止まった機械の部品のことなら、まず写真を送ってください」",
  },
];

/** 段階ごとに分けた項目（画面の見出し用） */
export const AIO_CHECK_GROUPS = CHOSEN_STAGES.map((s) => ({ ...s, keys: AIO_CHECK_LIST.filter((c) => c.stage === s.key).map((c) => c.key) }));

export const aioCheckLabel = (key: AioCheckKey) => AIO_CHECK_LIST.find((c) => c.key === key)?.label ?? key;

/** 一度に聞き返す質問の数。答える負担を増やさない */
export const MAX_AIO_QUESTIONS = 5;

/**
 * 足りない項目（数字の確かさは別の画面で確かめるので除く）に、必ず1つは質問をつける。
 * 「点数を上げるには」に出た項目に答える欄が無く、もう一度チェックしても質問が出ずに行き止まりになっていた（2026-12-13）。
 * AIが質問を作らなかった項目には、決まった質問（AIO_CHECK_LIST の ask）を足す
 */
export function ensureQuestions(items: AioCheckItem[], questions: AioCheckQuestion[]): AioCheckQuestion[] {
  const asked = new Set(questions.map((q) => q.key));
  const extra = items
    .filter((i) => !i.ok && i.key !== "facts" && !asked.has(i.key))
    .map((i) => {
      const c = AIO_CHECK_LIST.find((x) => x.key === i.key)!;
      return { key: i.key, text: c.ask, example: c.example };
    });
  return [...questions, ...extra].slice(0, MAX_AIO_QUESTIONS).map((q, n) => ({ ...q, id: `aq${n + 1}` }));
}

/**
 * 答えを書き込んで作った版をもう一度チェックしたとき、答えた項目は「足りない」に戻さない。
 * 答えたのに点数が77点のままで「答えても意味がない」と感じた（2026-12-13）
 */
export function keepAnswered(items: AioCheckItem[], answeredKeys: Set<AioCheckKey>): AioCheckItem[] {
  return items.map((i) => (!i.ok && i.key !== "facts" && answeredKeys.has(i.key) ? { ...i, ok: true, note: "答えてもらった内容が入っています" } : i));
}

const plain = (blocks: Block[]) => blocks.flatMap((b) => (b.type === "list" ? b.items : [b.text])).join("\n");
const answered = (answers: Answer[], id: string) => answers.some((a) => a.questionId === id && !a.unknown && a.text.trim());

/** どの会社にも書ける強みの言葉。根拠と数字が無いと、AIにも読む人にも選ぶ理由にならない（docs/AIO.md「選ばれる決め手」） */
export const VAGUE_STRENGTH = /丁寧な対応|豊富な(経験|実績|知識)|親身|寄り添|高品質|お客様第一|誠心誠意|安心・安全|確かな技術/;

const AI_TONE = /いかがでしたか|と言えるでしょう|ではないでしょうか|重要です。|まとめると|魅力的/;

/**
 * 試作用のチェック（AIは使わない）。記事の文字と回答から、項目ごとに書けているかを簡単に見る。
 * 本物のチェックはAI（src/lib/ai/aioCheckPrompt.ts）が行い、同じ形で返す
 */
export function sampleAioCheck(input: { body: Block[]; answers: Answer[]; profile: CompanyProfile | null; facts: FactCheck[] }): Pick<AioCheck, "summary" | "items" | "questions"> {
  const text = plain(input.body);
  const banned = (input.profile?.bannedExpressions ?? "")
    .split(/[、,「」『』\s]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !/^(など|根拠|示せない|表現)$/.test(w));
  const usedBanned = banned.filter((w) => text.includes(w));
  const unchecked = input.facts.filter((f) => f.status === "unchecked").length;
  const ok: Record<AioCheckKey, [boolean, string]> = {
    experience: answered(input.answers, "q1") ? [true, "実際のご相談が書けています"] : [false, "実際にあったご相談の話がまだありません"],
    numbers: /[0-9０-９]/.test(text) ? [true, "数字が入っています"] : [false, "費用や日数などの数字がありません"],
    entity: input.profile ? [true, "会社のことが分かります"] : [false, "どこの会社の話かが分かりません"],
    qa: answered(input.answers, "q2") || answered(input.answers, "q2_followup") ? [true, "お客様の質問に答える形になっています"] : [false, "お客様の質問と答えがありません"],
    comparison: answered(input.answers, "q8") || /比べ|違い|選び|ほかの/.test(text) ? [true, "選ぶときの材料があります"] : [false, "ほかの頼み先と比べた違いがありません"],
    expertise: answered(input.answers, "q4") ? [true, "プロならではの注意点があります"] : [false, "注意点やよくある誤解がありません"],
    feeling: answered(input.answers, "q6") || /と言われ|と言って|うれし|喜ん|大切に|気持ち/.test(text) ? [true, "お客様の気持ちや作り手の想いが伝わります"] : [false, "お客様の言葉や、大切にしたことがまだありません"],
    action: answered(input.answers, "q5") || (!!input.profile?.contact && text.includes(input.profile.contact)) ? [true, "問い合わせ先があります"] : [false, "読んだ人が次にすることがありません"],
    trust: usedBanned.length === 0 ? [true, "大げさな言い切りはありません"] : [false, "根拠を示しにくい言い切りがあります"],
    proof: VAGUE_STRENGTH.test(text)
      ? [false, "どの会社にも書ける強みの言葉があります。根拠や数字に置きかえましょう"]
      : /[0-9０-９]/.test(text) && (answered(input.answers, "q2") || /ので|ため|から/.test(text))
        ? [true, "強みが、根拠と数字で書けています"]
        : [false, "強みを支える根拠や数字がまだありません"],
    facts: unchecked === 0 ? [true, "数字や実績は確認済みです"] : [false, `数字や実績が${unchecked}か所、まだ確認されていません（「確かめる」から確かめられます）`],
    words: usedBanned.length === 0 ? [true, "使ってほしくない言葉は入っていません"] : [false, `「${usedBanned.join("」「")}」が入っています`],
    ai_tone: AI_TONE.test(text) ? [false, "決まり文句のような言い回しがあります"] : [true, "決まり文句は見当たりません"],
  };
  const items: AioCheckItem[] = AIO_CHECK_LIST.map((c) => ({ key: c.key, ok: ok[c.key][0], note: ok[c.key][1] }));
  // 確かめ方が別にある項目（要確認タブ）は聞き返さない
  const questions: AioCheckQuestion[] = items
    .filter((i) => !i.ok && i.key !== "facts")
    .slice(0, MAX_AIO_QUESTIONS)
    .map((i, n) => {
      const c = AIO_CHECK_LIST.find((x) => x.key === i.key)!;
      return { id: `aq${n + 1}`, key: i.key, text: c.ask, example: c.example };
    });
  const good = items.filter((i) => i.ok).length;
  const summary =
    questions.length === 0
      ? `${items.length}項目のうち${good}項目が書けています。AIに選ばれて、読んだ人にも選ばれやすい記事です。`
      : `${items.length}項目のうち${good}項目が書けています。あと${questions.length}つ教えてもらえると、AIにも読んだ人にも、もっと選ばれやすくなります。`;
  return { summary, items, questions };
}

/**
 * 試作用の反映（AIは使わない）。聞き返しの答えを「補足」として本文の終わりの前に足す。
 * 本物はAIの書き手が、答えを本文の合う場所に書き込む
 */
export function sampleApplyAnswers(body: Block[], questions: AioCheckQuestion[], answers: Answer[]): Block[] {
  const add = questions
    .map((q) => answers.find((a) => a.questionId === q.id))
    .filter((a): a is Answer => !!a && !a.unknown && !!a.text.trim())
    .map((a) => ({ type: "paragraph" as const, text: /[。！？]$/.test(a.text.trim()) ? a.text.trim() : `${a.text.trim()}。` }));
  if (add.length === 0) return body;
  const lastHeading = body.map((b) => b.type).lastIndexOf("heading");
  const at = lastHeading > 0 ? lastHeading : body.length;
  return [...body.slice(0, at), { type: "heading", level: 2, text: "補足" }, ...add, ...body.slice(at)];
}
