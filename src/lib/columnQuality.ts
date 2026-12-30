// 読みもの（/column）を公開する前の機械の点検（docs/COLUMN_BACKLOG.md「公開前の関門」）。
// 2026-12-29 田村さん（別プロジェクト「比較・広告サイト」で「ここ以外のプロジェクトも同様に」）：
//   本数より質。Google検索から弾かれないように、根拠のない数字・切れたリンク・似すぎた記事を機械で調べ、
//   ほかのサイトに無い中身を1つ言えない記事は出さない。どれか1つでも通らなければ、その回は出さない。
// ここは調べ方（純粋な関数）だけ。ネットと AI を使う点検は columnPrecheck.test.ts（COLUMN_PRECHECK=slug のときだけ動く）。

import type { Column } from "./column";

/** この日からあとに公開する記事は、関門（独自の中身・似すぎない・直した記録）を全部通す。それより前の記事は月ごとの見直しで直す */
export const QUALITY_GATE_FROM = "2026-12-29";

/** 読む人に見える文章（題名・答え・本文・図・聞き書き・しおりの言葉）。fiction=false なら架空の聞き書きを除く */
export function columnText(c: Column, opts: { fiction?: boolean } = {}): string {
  const parts: string[] = [c.title, c.lead, ...c.summary, c.intro ?? "", c.closing ?? ""];
  for (const s of c.sections) {
    parts.push(s.h, s.answer, ...(s.body ?? []), ...(s.list ?? []), ...(s.after ?? []), s.talk?.text ?? "");
    for (const t of s.chat ?? []) parts.push(t.q, ...t.a);
    if (s.figure) parts.push(JSON.stringify(s.figure));
    if (s.interview && opts.fiction !== false) parts.push(...s.interview.lines.map((l) => l.text));
  }
  return parts.filter(Boolean).join("\n");
}

/** 似ているかを比べる文章：題名・答え・見出しと短い答え（記事の「問いと答え」の骨組み） */
export function columnCore(c: Column): string {
  return [c.title, ...c.summary, ...c.sections.flatMap((s) => [s.h, s.answer])].join("\n");
}

const norm = (s: string) => s.normalize("NFKC").replace(/[\s、。・「」『』（）()｜|？?！!：:,.\-—…]/g, "");

function grams(s: string, n = 3): Set<string> {
  const t = norm(s);
  const out = new Set<string>();
  for (let i = 0; i + n <= t.length; i++) out.add(t.slice(i, i + n));
  return out;
}

/** 文字の3つ組の重なり（Jaccard、0〜1）。言いかえには弱いが、同じ問いの記事を2本作ったときはここで上がる */
export function similarity(a: string, b: string): number {
  const A = grams(a);
  const B = grams(b);
  if (A.size === 0 || B.size === 0) return 0;
  let both = 0;
  for (const g of A) if (B.has(g)) both++;
  return both / (A.size + B.size - both);
}

/**
 * 似すぎの線。2026-12-28 時点の84本で、骨組み（columnCore）の最大は 0.187（small-lot と lead-time）、題名の最大は 0.26。
 * それを少し超える所に置き、ほかの記事をなぞって書いたものを止める（columnQuality.test.ts が既存の記事で確かめる）。
 * 文字の重なりなので、言いかえた同じ問い（例：「AIO対策の会社は、どう選ぶ？」と aio-choose は 0.13）は拾えない。
 * そこは columnPrecheck.test.ts で、書いた Claude とは別の AI が既存の題名と比べて判断する
 */
export const TOO_SIMILAR = { core: 0.22, title: 0.4 } as const;

export interface SimilarHit {
  slug: string;
  core: number;
  title: number;
}

/** c と、ほかの記事の似ている度合い（高い順） */
export function similarColumns(c: Column, others: Column[]): SimilarHit[] {
  const core = columnCore(c);
  return others
    .filter((o) => o.slug !== c.slug)
    .map((o) => ({ slug: o.slug, core: similarity(core, columnCore(o)), title: similarity(c.title, o.title) }))
    .sort((x, y) => y.core - x.core || y.title - x.title);
}

export function tooSimilar(c: Column, others: Column[]): SimilarHit[] {
  return similarColumns(c, others).filter((h) => h.core >= TOO_SIMILAR.core || h.title >= TOO_SIMILAR.title);
}

/**
 * 根拠が要る数字（割合・金額・件数・期間・倍・順位など）。「3つのこと」「2か所」のような数え方は拾わない。
 * 日付（2026年12月9日、2026-12）は出典の更新日なので拾わない
 */
const CLAIM_NUMBER =
  /(?:約|およそ|最大|最低|平均|上位)?[0-9０-９][0-9０-９,，.．]*(?:\s*[〜~～-]\s*[0-9０-９][0-9０-９,，.．]*)?\s*(?:%|％|パーセント|割|万円|億円|円|万件|件|万社|社|万人|人|倍|時間|営業日|日間|日|週間|か月|ヶ月|カ月|年間|年|位|項目|回|本|字|秒|分)/g;
const DATE_LIKE = /^[0-9０-９]{4}\s*年$/;

export function claimNumbers(text: string): string[] {
  const out = new Set<string>();
  const t = text.normalize("NFKC");
  for (const m of t.matchAll(CLAIM_NUMBER)) {
    const s = m[0].replace(/\s+/g, "");
    if (DATE_LIKE.test(s)) continue;
    const at = m.index ?? 0;
    // 「2026年12月」のように月へ続く年、「12月9日」の日は日付として扱う
    if (/年$/.test(s) && /^[0-9]{1,2}月/.test(t.slice(at + m[0].length, at + m[0].length + 3))) continue;
    if (/^[0-9]{1,2}日$/.test(s) && t[at - 1] === "月") continue;
    out.add(s);
  }
  return [...out];
}

/** 数字の部分だけ（「約30%」→「30」）。出典の文章に同じ数字があるかを見るのに使う */
export function digitsOf(n: string): string[] {
  return (n.normalize("NFKC").replace(/[,，]/g, "").match(/[0-9]+(?:\.[0-9]+)?/g) ?? []).filter(Boolean);
}

/** 根拠の文章（出典のページ・サービスの事実）に、その数字が出てくるか */
export function numberHasBasis(n: string, basis: string): boolean {
  const b = basis.normalize("NFKC").replace(/[,，]/g, "");
  return digitsOf(n).every((d) => new RegExp(`(^|[^0-9.])${d.replace(".", "\\.")}([^0-9]|$)`).test(b));
}

/** HTML から読む文章だけを取り出す（script・style を除く） */
export function htmlToText(html: string): string {
  // 本文の枠（article・main）があればそこだけを読む。メニューや一覧で出典の本文が切れないように
  const body = html.match(/<article[\s>][\s\S]*<\/article>/i)?.[0] ?? html.match(/<main[\s>][\s\S]*<\/main>/i)?.[0] ?? html;
  return body
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * ロボットからの読み込みを断る所（ブラウザでは開ける）。403 でも「切れたリンク」とはせず、要確認として出す。
 * ここに載せた所の数字は機械では確かめられないので、数字の根拠には使えない（別の出典を足すか、数字を書かない）
 */
export const BOT_BLOCKING_HOSTS = ["www.iso.org", "www.jftc.go.jp", "www.meti.go.jp", "www.nta.go.jp"];

export type LinkState = "ok" | "broken" | "blocked";

/** HTTP の状態からリンクの状態を決める。404・410・5xx・つながらない＝切れている */
export function linkState(url: string, status: number | null): LinkState {
  if (status !== null && status >= 200 && status < 400) return "ok";
  const host = new URL(url).host;
  if ((status === 401 || status === 403 || status === 429) && BOT_BLOCKING_HOSTS.includes(host)) return "blocked";
  return "broken";
}

/**
 * e-Gov法令検索の条文ページ（laws.e-gov.go.jp/law/<法令ID>）は画面をあとから組み立てるので、本文が取れない。
 * 関門では同じ法令を e-Gov の法令API（本文入りのXML）から読む。ほかのアドレスは null
 */
export function egovLawApiUrl(url: string): string | null {
  const m = url.match(/^https:\/\/laws\.e-gov\.go\.jp\/law\/([0-9A-Za-z_]+)/);
  return m ? `https://laws.e-gov.go.jp/api/1/lawdata/${m[1]}` : null;
}

const KANJI_DIGIT: Record<string, number> = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const KANJI_UNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };

/** 条文の漢数字（「六十日」「百二十日」）を算用数字にする。条文の数字を記事の数字と突き合わせるため */
export function kanjiNumbersToDigits(text: string): string {
  return text.replace(/[〇一二三四五六七八九十百千]+/g, (s, at: number, all: string) => {
    // 「一方的」「一部」のような言葉は変えない。十・百・千を含むか、日・円などの単位が続くときだけ数字にする
    if (!/[十百千]/.test(s) && (s.length > 1 || !/^(日|円|年|月|箇月|週|人|回|割|分)/.test(all.slice(at + s.length)))) return s;
    let total = 0;
    let digit = 0;
    for (const ch of s) {
      if (ch in KANJI_DIGIT) digit = KANJI_DIGIT[ch];
      else {
        total += (digit || 1) * KANJI_UNIT[ch];
        digit = 0;
      }
    }
    return String(total + digit);
  });
}
