// 読みもの（/column）を GPT と Gemini に校閲・採点してもらう（docs/COLUMN_BACKLOG.md の手順4）。
// 使い方：COLUMN_DUMP=llmo,equipment npx vitest run src/lib/columnDump.test.ts  → /tmp/column-review/articles.md
//         node scripts/column/review.mjs /tmp/column-review/articles.md /tmp/column-review/r1
//         → r1-gpt.md・r1-gemini.md（キーは OPENAI_API_KEY・GEMINI_API_KEY。値は表に出さない）
// 採点は 10点満点で、9.5点に届くまで直してから公開する。

import fs from "node:fs";

const [articlesPath, out, extra = ""] = process.argv.slice(2);
if (!articlesPath || !out) {
  console.error("使い方：node scripts/column/review.mjs <記事.md> <出力の頭> [前回の指摘の要約]");
  process.exit(1);
}
const facts = JSON.parse(fs.readFileSync(new URL("./facts.json", import.meta.url), "utf8")).facts;
const rules = `書いてはいけないこと：他社の料金や比較、「〇〇すれば紹介・引用される」の言い切り、問い合わせ増の約束、確かめられない画面名や手順、Googleの見解をほかのAIへ広げること、架空の例を実績に見せること、既存のお客様の扱い（招待・無料）に触れること、料金ページとの食い違い。
型（2026-11-08 決定。これに沿っていれば型の指摘はしない）：答え2〜3行 → 冒頭の写真1枚 → 前置き1〜2文（画面では案内役しおりの吹き出し。問いの形でなくてよい）→ 見出しは問い。各見出しは「短い答え→図か写真→本文→（聞き書き）→（しおりに聞いてみた）」の順に画面に出る → 結び1文。しおりのイラスト・しおりのひとことは使わない。「しおりに聞いてみた」は読む人の素朴な質問にしおりが短く答えるチャットで、見出し4つで2か所・5〜6つで3か所、隣り合わせない。聞き書きの枠は画面で「聞き書きの例（架空の例です）」と出る。写真の下には「写真はイメージです」と出る。`;
const brief = `あなたは、小さな製造業の社長に向けたAIOの読みものの校閲者です。あなた自身の意見だけで答えてください（他のAIの発言を想像しないでください）。

${facts}

${rules}
${extra ? `\n前回の指摘と直したこと：${extra}\n` : ""}
次を、短く具体的に答えてください。
1. 事実の誤り・言い過ぎ（直す文の案も）
2. サービスの事実との食い違い
3. 社長（製造業、ITが得意でない）が読んで分かりにくい所
4. 1本ずつ10点満点の採点（AIOとして／読者にとって）と、9.5点に届かない理由
5. 公開してよいか（はい／直してから／いいえ）

--- 記事 ---
${fs.readFileSync(articlesPath, "utf8")}`;

async function gpt() {
  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.REVIEW_GPT_MODEL || "gpt-6.1-sol", input: brief, store: false }),
  });
  const j = await r.json();
  if (!r.ok) return `ERROR ${r.status} ${JSON.stringify(j).slice(0, 300)}`;
  return j.output_text ?? j.output?.flatMap((o) => o.content ?? []).map((c) => c.text ?? "").join("\n");
}
async function gemini() {
  const model = process.env.REVIEW_GEMINI_MODEL || "gemini-4-argon";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: brief }] }] }),
  });
  const j = await r.json();
  if (!r.ok) return `ERROR ${r.status} ${JSON.stringify(j).slice(0, 300)}`;
  return j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}
const [a, b] = await Promise.all([gpt(), gemini()]);
fs.writeFileSync(`${out}-gpt.md`, a);
fs.writeFileSync(`${out}-gemini.md`, b);
console.log(`保存しました：${out}-gpt.md（${a.length}字）、${out}-gemini.md（${b.length}字）`);
