// 読みものの公開前の関門（docs/COLUMN_BACKLOG.md「公開前の関門」）。ネットと AI を使うので COLUMN_PRECHECK=slug のときだけ動く。
// 使い方：COLUMN_PRECHECK=<slug> npx vitest run src/lib/columnPrecheck.test.ts（古い記事の直しは COLUMN_PRECHECK_MODE=fix も付ける）
//   → 結果を /tmp/column-review/precheck-<slug>.md に書く。1つでも落ちたら、その回は公開しない。
// 調べること：
//   1. ほかのサイトに無い中身（unique）が書いてある
//   2. ほかの記事と似すぎていない（文字の重なり）
//   3. 出典のリンクが切れていない
//   4. 根拠が要る数字が、出典のページかサービスの事実（scripts/column/facts.json）に出てくる
//   5. 書いた Claude とは別の AI（GPT、つながらなければ Gemini）が、出典の本文と突き合わせる：
//      出典に無い事実・同じ問いの既存記事・unique が本当にほかに無い中身か
// キー（OPENAI_API_KEY・GEMINI_API_KEY）の値は表に出さない。

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COLUMNS, type Column } from "./column";
import { claimNumbers, columnText, egovLawApiUrl, htmlToText, kanjiNumbersToDigits, linkState, numberHasBasis, similarColumns, tooSimilar, type LinkState } from "./columnQuality";

const slug = process.env.COLUMN_PRECHECK ?? "";
// 古い記事の直し（COLUMN_PRECHECK_MODE=fix）では「既存の記事と同じ問い」で止めず、報告に回す（まとめる・消すは田村さんに聞く）
const fixMode = process.env.COLUMN_PRECHECK_MODE === "fix";
const FACTS: string = JSON.parse(fs.readFileSync("scripts/column/facts.json", "utf8")).facts;
const OUT_DIR = "/tmp/column-review";

function pdfToText(buf: Buffer): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "precheck-pdf-"));
  try {
    const file = path.join(dir, "source.pdf");
    fs.writeFileSync(file, buf);
    const out = execFileSync("pdftotext", ["-enc", "UTF-8", file, "-"], { maxBuffer: 50_000_000, timeout: 30_000 }).toString("utf8");
    // 本文の改行・空白をつめ、50万円・６０日のような全角数字も読めるようにする
    return out.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0)).replace(/[ \t\u3000]+/g, " ").replace(/ (?=[^\x00-\x7f])|(?<=[^\x00-\x7f]) /g, "").replace(/\s*\n\s*/g, "\n");
  } catch {
    return "";
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function fetchPage(url: string): Promise<{ status: number | null; text: string }> {
  try {
    const r = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(25_000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; column-precheck)", "accept-language": "ja,en;q=0.8" },
    });
    const type = r.headers.get("content-type") ?? "";
    // 役所の公募要領などは PDF。pdftotext があれば本文にして突き合わせる（無ければ空のまま＝本文を読めなかった扱い）
    if (type.includes("pdf") || /\.pdf(\?|#|$)/i.test(url)) return { status: r.status, text: r.ok ? pdfToText(Buffer.from(await r.arrayBuffer())) : "" };
    const body = await r.text();
    // e-Gov の条文ページは本文が後から出るので、同じ法令を法令APIから読む（漢数字は算用数字に）
    const api = r.ok ? egovLawApiUrl(url) : null;
    if (api) {
      const law = await fetch(api, { signal: AbortSignal.timeout(25_000) });
      // 条ごとに1行にする。民法のような長い法令でも、記事と同じ言葉のある条だけを残せるように（1行のままだと先頭しか読めない）
      if (law.ok) return { status: r.status, text: kanjiNumbersToDigits((await law.text()).split(/<\/Article>/).map(htmlToText).filter(Boolean).join("\n")) };
    }
    return { status: r.status, text: htmlToText(body) };
  } catch {
    return { status: null, text: "" };
  }
}

interface AiVerdict {
  unsupported: { claim: string; why: string }[];
  sameQuestionAs: string | null;
  uniqueOk: boolean;
  uniqueWhy: string;
}

// 長い出典（50ページの公募要領など）は先頭だけだと肝心の所が切れる。記事と同じ言葉（漢字・カタカナ3字以上）や数字を含む行の前後を、元の順のまま残す
function focusText(text: string, article: string, limit: number): string {
  if (text.length <= limit) return text;
  const terms = new Set(article.match(/[\p{Script=Han}\p{Script=Katakana}ー]{3,}|\d[\d,.]*/gu) ?? []);
  // 改行の無いページ（個人情報保護委員会のQ&Aなど）や長い条は1行が数万字になり、先頭しか残らない。長い行は文（。）ごとに分ける
  const lines = text.split("\n").flatMap((l) => (l.length > 2000 ? l.split(/(?<=。)/) : [l]));
  // どの行にも出る言葉（補助金・交付決定など）より、少ない行にしか出ない言葉（処分制限・50万円など）を重く見る
  const hits = new Map([...terms].map((t) => [t, lines.filter((l) => l.includes(t)).length]));
  const score = lines.map((l) => [...terms].reduce((n, t) => (l.includes(t) ? n + 1 / (hits.get(t) || 1) : n), 0));
  const order = score.map((n, i) => [n, i] as const).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]);
  const keep = new Set<number>();
  let size = 0;
  for (const [, i] of order) {
    for (let j = Math.max(0, i - 2); j <= Math.min(lines.length - 1, i + 2); j++) {
      if (keep.has(j)) continue;
      keep.add(j);
      size += lines[j].length + 1;
    }
    if (size >= limit) break;
  }
  const out: string[] = [];
  let last = -2;
  for (const i of [...keep].sort((a, b) => a - b)) {
    if (i !== last + 1) out.push("…");
    out.push(lines[i]);
    last = i;
  }
  return out.join("\n").slice(0, limit);
}

function aiBrief(c: Column, sources: { label: string; url: string; text: string }[]): string {
  const others = COLUMNS.filter((o) => o.slug !== c.slug)
    .map((o) => `- ${o.slug}：${o.title}`)
    .join("\n");
  const src = sources
    .map((s) => `### ${s.label}（${s.url}）\n${s.text ? focusText(s.text, columnText(c), 24_000) : "（本文を読めなかった）"}`)
    .join("\n\n")
    .slice(0, 90_000);
  return `あなたは、小さな製造業の社長に向けた読みもの（AIOえらばれ帳の /column）の事実確認係です。書いたのは別のAIです。甘くせず、根拠のある指摘だけをしてください。

## 調べること
A. 記事の中の「確かめられる事実」を1つずつ、下の「出典の本文」か「サービスの事実」と突き合わせる。対象は次の4種類だけ：
   - 数字（割合・金額・件数・期間・日数・順位など）
   - Google・OpenAI など会社や役所が「こう案内している／こう決めている」という文
   - 法律・制度・補助金・税・安全・健康にかかわる文
   - このサービス（AIOえらばれ帳）ができること・料金・条件
   出典にもサービスの事実にも無い、または食い違うものを unsupported に入れる。一般的な助言（「項目は少ないほうが答えやすい」など）や、架空の例と明記された聞き書きは対象外。
B. 既存の記事の中に、この記事と「同じ問いに答えている」ものがあれば、その slug を sameQuestionAs に入れる（言いかえでも同じ問いなら同じ。切り口が違い、読む人が両方読む理由があるなら null）。
C. 「ほかのサイトに無い中身」として書き手が挙げたもの（unique）が、①記事の中に実際にあり、②「AIO対策とは」などの一般的な解説サイトにふつうに載っている内容ではないか。両方そろえば uniqueOk を true。

## サービスの事実
${FACTS}

## 書き手が挙げた「ほかのサイトに無い中身」
${c.unique ?? "（書かれていない）"}

## 既存の記事（slug：題名）
${others}

## 記事（${c.slug}）
${columnText(c)}

## 出典の本文
${src || "（出典なし）"}

## 答え方
次の JSON だけを返してください（前後に文章を付けない）：
{"unsupported":[{"claim":"記事の文","why":"出典のどこと食い違うか、または出典に無いこと"}],"sameQuestionAs":null,"uniqueOk":true,"uniqueWhy":"一文で"}`;
}

async function askGpt(brief: string): Promise<string> {
  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}` },
    body: JSON.stringify({ model: process.env.REVIEW_GPT_MODEL || "gpt-6.1-sol", input: brief, store: false }),
    signal: AbortSignal.timeout(240_000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`GPT ${r.status}`);
  return j.output_text ?? j.output?.flatMap((o: { content?: { text?: string }[] }) => o.content ?? []).map((x: { text?: string }) => x.text ?? "").join("\n");
}

async function askGemini(brief: string): Promise<string> {
  const model = process.env.REVIEW_GEMINI_MODEL || "gemini-4-argon";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: brief }] }], generationConfig: { responseMimeType: "application/json" } }),
    signal: AbortSignal.timeout(240_000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Gemini ${r.status}`);
  return j.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
}

function parseVerdict(raw: string): AiVerdict {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("AIの答えが JSON ではありません");
  const v = JSON.parse(m[0]);
  return { unsupported: v.unsupported ?? [], sameQuestionAs: v.sameQuestionAs ?? null, uniqueOk: v.uniqueOk === true, uniqueWhy: v.uniqueWhy ?? "" };
}

describe.skipIf(!slug)("読みものの公開前の関門", () => {
  it(
    `${slug} を出してよいか`,
    async () => {
      const c = COLUMNS.find((x) => x.slug === slug);
      expect(c, `${slug} が COLUMNS にない`).toBeTruthy();
      if (!c) return;
      const fails: string[] = [];
      const notes: string[] = [];

      // 1. ほかのサイトに無い中身
      if (!c.unique || c.unique.trim().length < 20) fails.push("ほかのサイトに無い中身（unique）が書かれていない（20字以上）");

      // 2. 似すぎ
      const near = tooSimilar(c, COLUMNS);
      for (const h of near) fails.push(`似すぎ：${h.slug}（骨組み ${h.core.toFixed(2)}・題名 ${h.title.toFixed(2)}）`);
      const top = similarColumns(c, COLUMNS).slice(0, 3);
      notes.push(`いちばん近い記事：${top.map((h) => `${h.slug}（${h.core.toFixed(2)}／${h.title.toFixed(2)}）`).join("、")}`);

      // 3. 出典のリンク
      const pages: { label: string; url: string; text: string; state: LinkState }[] = [];
      for (const s of c.sources ?? []) {
        const p = await fetchPage(s.url);
        const state = linkState(s.url, p.status);
        pages.push({ ...s, text: state === "ok" ? p.text : "", state });
        if (state === "broken") fails.push(`切れたリンク：${s.url}（${p.status ?? "つながらない"}）`);
        if (state === "blocked") notes.push(`要確認：${s.url} はロボットの読み込みを断る所（${p.status}）。ここの数字は根拠に使えない`);
      }

      // 4. 根拠の要る数字
      const basis = [FACTS, ...pages.map((p) => p.text)].join("\n");
      const nums = claimNumbers(columnText(c, { fiction: false }));
      const noBasis = nums.filter((n) => !numberHasBasis(n, basis));
      for (const n of noBasis) fails.push(`出どころに無い数字：「${n}」（出典を足すか、数字を書かない）`);
      notes.push(`調べた数字：${nums.join("、") || "なし"}`);

      // 5. 別の AI が出典と突き合わせる
      const brief = aiBrief(c, pages);
      let who = "GPT";
      let raw = "";
      try {
        raw = await askGpt(brief);
      } catch (e) {
        notes.push(`GPT につながらない（${(e as Error).message}）→ Gemini で確かめた`);
        who = "Gemini";
        try {
          raw = await askGemini(brief);
        } catch (e2) {
          fails.push(`別のAIでの突き合わせができない（${(e2 as Error).message}）`);
        }
      }
      if (raw) {
        try {
          const v = parseVerdict(raw);
          for (const u of v.unsupported) fails.push(`${who}：出典に無い・食い違う「${u.claim}」— ${u.why}`);
          if (v.sameQuestionAs) {
            const msg = `${who}：既存の記事 ${v.sameQuestionAs} と同じ問い`;
            if (fixMode) notes.push(`${msg}（まとめる・消すかは田村さんに聞く）`);
            else fails.push(msg);
          }
          if (!v.uniqueOk) fails.push(`${who}：ほかのサイトに無い中身と言えない — ${v.uniqueWhy}`);
          else notes.push(`${who}：ほかに無い中身 — ${v.uniqueWhy}`);
        } catch (e) {
          fails.push(`${who} の答えを読めない（${(e as Error).message}）`);
        }
      }

      fs.mkdirSync(OUT_DIR, { recursive: true });
      const report = `# 公開前の関門：${c.slug}\n\n結果：${fails.length ? "出さない" : "出してよい"}\n\n## 落ちたところ\n${fails.map((f) => `- ${f}`).join("\n") || "- なし"}\n\n## メモ\n${notes.map((n) => `- ${n}`).join("\n")}\n`;
      fs.writeFileSync(`${OUT_DIR}/precheck-${c.slug}.md`, report);
      expect(fails, report).toEqual([]);
    },
    600_000,
  );
});
