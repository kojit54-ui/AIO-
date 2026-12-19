// AIに紹介されたかのチェックで聞く質問（画面とサーバーの両方で使う）。src/lib/growth/mentions.ts

import type { HearingAnswer } from "@/prototype/growth";

/** 1社が1か月に調べられる回数（1回で質問を最大3つ） */
export const MONTHLY_MENTION_CHECKS = 4;
export const MAX_MENTION_QUESTIONS = 3;

const first = (s: string) => s.split(/[\n、。,／/]/).map((x) => x.trim()).find(Boolean) ?? "";

/** ヒアリングの答えから、お客様がAIに聞きそうな質問を作る（AIは使わない） */
export function mentionQuestions(hearing: Record<string, HearingAnswer>): string[] {
  const t = (id: string) => (hearing[id] && !hearing[id].draft ? hearing[id].text.trim() : "");
  const clean = (x: string) => x.replace(/^例：/, "").trim();
  // 地域は最初の1つだけ（「さくら市と南町」→「さくら市」）。長いものは地名ではないので使わない
  const areaRaw = clean(first(t("area"))).split(/と|・/)[0].trim();
  const area = areaRaw.length <= 12 ? areaRaw : "";
  const services = t("services")
    .split(/[\n、,／/。]/)
    .map(clean)
    .filter((x) => x && x.length <= 24)
    .slice(0, 2);
  const business = clean(first(t("business")));
  const where = area ? `${area}で` : "";
  const out = services.map((s) => `${where}${s}を頼むなら、どこがおすすめ？`);
  if (business && business.length <= 20) out.push(`${where}${business}でおすすめのところは？`);
  return [...new Set(out)].slice(0, MAX_MENTION_QUESTIONS);
}


/** 会社名から、AIの答えに出てきそうな呼び方を作る（「株式会社さくら工房」→「さくら工房」も探す） */
export function companyNameVariants(name: string): string[] {
  const base = name.trim();
  // 後ろの（ ）書き（「（本社）」など）は、AIの答えには出てこないことが多いので外した形も探す
  const noParen = base.replace(/\s*[（(][^（）()]*[）)]\s*$/, "").trim();
  const stripped = noParen.replace(/^(株式会社|有限会社|合同会社|合資会社|（株）|\(株\)|㈱|（有）|\(有\)|㈲)\s*/, "").replace(/\s*(株式会社|有限会社|合同会社|（株）|\(株\)|㈱)$/, "").trim();
  return [...new Set([base, noParen, stripped, ...base.split(/[\s　]/)])].filter((n) => n.length >= 2 && !/^(株式会社|有限会社|合同会社)$/.test(n));
}

/** サイトのアドレスから、出典と比べる名前（ドメイン）を取り出す。Search Console の sc-domain: にも対応 */
export function siteDomain(url: string | null | undefined): string | null {
  if (!url) return null;
  const s = url.trim();
  if (s.startsWith("sc-domain:")) return s.slice("sc-domain:".length).replace(/^www\./, "") || null;
  try {
    return new URL(s).hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

export interface QuestionToWrite {
  question: string;
  /** AIがその答えで参考にしたサイト（サイトの名前、2つまで） */
  citedSites: string[];
}

/**
 * AIに聞いても、まだ会社が出てこない質問。いちばん新しい回の結果だけで判断し、
 * 同じ質問をテーマにした記事があるものと、サンプルは外す。記事を書くきっかけに使う
 */
export function questionsToWrite(
  mentions: { question: string; mentioned: boolean; isSample: boolean; createdAt: string; sources: { url: string }[] }[],
  writtenThemes: string[],
  max = 3,
): QuestionToWrite[] {
  // 使うのは、いちばん新しい回の結果だけ（質問の作り方が変わると、前の回の質問は今の会社に合わないことがある）
  const sorted = [...mentions].filter((m) => !m.isSample).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lastRun = sorted[0]?.createdAt.slice(0, 16);
  const latest = new Map<string, (typeof mentions)[number]>();
  for (const m of sorted) if (m.createdAt.slice(0, 16) === lastRun && !latest.has(m.question)) latest.set(m.question, m);
  const written = new Set(writtenThemes.map((t) => t.trim()));
  return [...latest.values()]
    .filter((m) => !m.mentioned && !m.isSample && !written.has(m.question.trim()))
    .slice(0, max)
    // 依頼先を探す質問（「どこがおすすめ？」など）を先に。頼む直前の人に、いちばん近い質問だから
    .sort((a, b) => Number(isPickQuestion(b.question)) - Number(isPickQuestion(a.question)))
    .map((m) => ({ question: m.question, citedSites: [...new Set(m.sources.map((s) => siteName(s)).filter((d): d is string => !!d))].slice(0, 2) }));
}

/** 依頼先を探す聞き方の質問か */
export const isPickQuestion = (q: string) => /どこ|おすすめ|会社は|頼むなら/.test(q);

/** 出典の名前を短く（「東京のブランディング会社｜ブランド戦略の株式会社TCD」→ 後ろの「ブランド戦略の株式会社TCD」）。無ければドメイン */
export function siteName(source: { url: string; title?: string }): string | null {
  const parts = (source.title ?? "").split(/\s*[|｜]\s*|\s+[-–—]\s+/).map((x) => x.trim()).filter(Boolean);
  const pick = parts.find((x) => /株式会社|有限会社|合同会社|（株）|協会|機構|庁|省|県|市|区|町|村|組合|会議所/.test(x)) ?? parts[parts.length - 1] ?? parts[0];
  const name = pick && !/^https?:/.test(pick) ? Array.from(pick).slice(0, 24).join("") : null;
  return name || siteDomain(source.url);
}

/** AIの答えの抜き出しを、文の切れ目で終える。途中で切れたら「…」を付ける */
export function excerptForDisplay(text: string): string {
  const t = cleanAnswerText(text);
  if (/[。！？!?」）)]$/.test(t)) return t;
  const cut = Math.max(t.lastIndexOf("。"), t.lastIndexOf("！"), t.lastIndexOf("？"));
  return cut >= 15 ? t.slice(0, cut + 1) : `${t}…`;
}

/** 質問から記事を始めるときの「誰のどんな悩み」 */
export const readerProblemForQuestion = (question: string) => `AIに「${question}」と聞いて、頼み先を探している人`;

/** AIの答えの文から、Markdown の記号と、文中のリンク（出典は別に出す）を取る */
export function cleanAnswerText(text: string): string {
  return text
    .replace(/\(\s*\[[^\]]*\]\([^)]*\)\s*\)/g, "") // （[tcd.jp](https://...)）のような出典の書き方
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\s*#{2,}\s*$/gm, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** AIが作った質問として使えるか（短すぎ・長すぎ・会社名入り・質問でないものを外す） */
export function usableQuestion(q: unknown, names: string[]): q is string {
  if (typeof q !== "string") return false;
  const s = q.trim();
  const len = Array.from(s).length;
  return len >= 8 && len <= 60 && /[？?]$/.test(s) && !names.some((n) => n.length >= 2 && s.includes(n));
}

/**
 * これまでのチェックで、AIが何度も参考にしたサイト（2026-12-19、海外の計測サービスの「引用元の分析」から取り入れ）。
 * 自分の会社のサイトとサンプルは除く。同じ質問の中で同じサイトが何回出ても1回と数える。2回以上のものだけ、多い順に5つまで
 */
export function frequentSources(mentions: { question: string; sources: { url: string; title: string }[]; isSample: boolean; createdAt: string }[], ownUrls: (string | null | undefined)[], limit = 5): { domain: string; name: string; url: string; count: number }[] {
  const own = new Set(ownUrls.map((u) => siteDomain(u ?? "")).filter((d): d is string => !!d));
  const tally = new Map<string, { domain: string; name: string; url: string; count: number }>();
  for (const m of mentions) {
    if (m.isSample) continue;
    const seen = new Set<string>();
    for (const s of m.sources) {
      const domain = siteDomain(s.url);
      if (!domain || own.has(domain) || seen.has(domain)) continue;
      seen.add(domain);
      const cur = tally.get(domain);
      if (cur) cur.count += 1;
      else tally.set(domain, { domain, name: siteName(s) ?? domain, url: `https://${new URL(s.url).hostname}/`, count: 1 });
    }
  }
  return [...tally.values()].filter((x) => x.count >= 2).sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain)).slice(0, limit);
}
