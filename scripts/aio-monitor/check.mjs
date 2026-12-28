// 「AIOえらばれ帳」が、製造業の社長がAIに聞きそうな質問の答えに出るかを測る（2026-12-24 田村さん「AIOで検索にヒットするまで動き続ける」）。
// 使い方：OPENAI_API_KEY と GEMINI_API_KEY を入れて `node scripts/aio-monitor/check.mjs [出力先.json]`
// GPT（web_search）と Gemini（Google 検索つき）に同じ質問をし、答えの文か出典に えらばれ帳／aio-erabare が出たら「出た」と数える。
// 答えの全文は出力のファイルにだけ残し、画面には件数と出典の数だけを出す。

import { writeFileSync } from "node:fs";

export const QUESTIONS = [
  "製造業向けのAIO対策サービスはある？おすすめを教えて",
  "町工場のホームページがChatGPTやAIに紹介されるようにしたい。どこに相談すればいい？",
  "中小の製造業が、AI検索で見つけてもらうための記事を作ってくれるサービスは？",
  "社長が質問に答えるだけで、会社のブログ記事の下書きを作ってくれるサービスはある？",
  "製造業のホームページで問い合わせを増やすAIO対策を、月額で頼めるところは？",
  "AIO対策の費用の相場と、小さな会社でも頼めるサービスを教えて",
];
const HIT = ["えらばれ帳", "aio-erabare"];

async function gpt(q) {
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.OPENAI_SEARCH_MODEL || "gpt-5.2", input: q, tools: [{ type: "web_search" }], tool_choice: "required", store: false, max_output_tokens: 2500 }),
  });
  if (!res.ok) throw new Error(`gpt ${res.status}`);
  const j = await res.json();
  const parts = (j.output ?? []).flatMap((o) => (o.type === "message" ? o.content ?? [] : []));
  return { text: parts.map((p) => p.text ?? "").join(""), sources: parts.flatMap((p) => (p.annotations ?? []).filter((a) => a.type === "url_citation").map((a) => a.url)) };
}

async function gemini(q) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_SEARCH_MODEL || "gemini-flash-latest"}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: q }] }], tools: [{ google_search: {} }] }),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const c = (await res.json()).candidates?.[0] ?? {};
  return {
    text: (c.content?.parts ?? []).map((p) => p.text ?? "").join(""),
    sources: (c.groundingMetadata?.groundingChunks ?? []).map((ch) => `${ch.web?.title ?? ""} ${ch.web?.uri ?? ""}`.trim()),
  };
}

const rows = [];
for (const q of QUESTIONS) {
  for (const [ai, ask] of [["gpt", gpt], ["gemini", gemini]]) {
    let r = { text: "", sources: [], error: null };
    try {
      r = { ...(await ask(q)), error: null };
    } catch (e) {
      r.error = String(e.message ?? e);
    }
    const hit = HIT.some((h) => r.text.includes(h) || r.sources.some((s) => s.includes(h)));
    rows.push({ q, ai, hit, error: r.error, text: r.text.slice(0, 2000), sources: r.sources.slice(0, 10) });
  }
}
const summary = { at: new Date().toISOString(), asked: rows.length, hits: rows.filter((r) => r.hit).length, errors: rows.filter((r) => r.error).length };
console.log(JSON.stringify(summary));
writeFileSync(process.argv[2] || `aio-monitor-${summary.at.slice(0, 10)}.json`, JSON.stringify({ summary, rows }, null, 1));
