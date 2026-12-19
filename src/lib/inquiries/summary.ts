// お問い合わせの記録（お客様が自分で残す）の型と、ホームに出す成果のまとめ。
// 2026-12-14 田村さん「問い合わせの記録を強くする」：続けるかの判断（月5万円の手応え）と効果の実証のため、
// どの記事を見て・受注したか・いくらかを残し、月ごとと記事ごとに数える。

export type InquiryChannel = "phone" | "form" | "mail" | "other";
export type InquiryOutcome = "talking" | "won" | "lost";
/** 相手がどこで知ったか（2026-12-19 田村さん「足す」。AIOの効果を数字で確かめるため）。聞いていなければ null */
export type InquirySource = "ai" | "search" | "referral" | "event" | "existing" | "other";

export interface Inquiry {
  id: string;
  /** YYYY-MM-DD（日本の日付） */
  receivedOn: string;
  /** 見た記事。分からなければ null */
  articleId: string | null;
  channel: InquiryChannel;
  /** どこで知ったか。聞いていなければ null */
  foundVia: InquirySource | null;
  outcome: InquiryOutcome;
  /** 受注金額（円）。分からなければ null */
  amountYen: number | null;
  note: string;
}

export const CHANNEL_LABEL: Record<InquiryChannel, string> = { phone: "電話", form: "フォーム", mail: "メール", other: "そのほか" };
export const SOURCE_LABEL: Record<InquirySource, string> = { ai: "AI（ChatGPTなど）", search: "検索", referral: "紹介・口コミ", event: "展示会・チラシ", existing: "前からのお客様", other: "そのほか" };
export const SOURCES: InquirySource[] = ["ai", "search", "referral", "event", "existing", "other"];
export const OUTCOME_LABEL: Record<InquiryOutcome, string> = { talking: "話し中・見積もり中", won: "受注した", lost: "見送り" };
export const MAX_NOTE = 200;

export interface InquirySummary {
  count: number;
  won: number;
  wonYen: number;
  talking: number;
  /** AI（ChatGPTなど）で知ったという問い合わせ */
  fromAi: number;
}

export function summarize(list: Inquiry[]): InquirySummary {
  return {
    count: list.length,
    won: list.filter((i) => i.outcome === "won").length,
    wonYen: list.reduce((n, i) => n + (i.outcome === "won" && i.amountYen ? i.amountYen : 0), 0),
    talking: list.filter((i) => i.outcome === "talking").length,
    fromAi: list.filter((i) => i.foundVia === "ai").length,
  };
}

/** その月（YYYY-MM）の記録だけ */
export const inMonth = (list: Inquiry[], month: string) => list.filter((i) => i.receivedOn.startsWith(month));

/** 記事ごとの件数（多い順）。見た記事が分からないものは数えない */
export function byArticle(list: Inquiry[]): { articleId: string; count: number; won: number }[] {
  const m = new Map<string, { articleId: string; count: number; won: number }>();
  for (const i of list) {
    if (!i.articleId) continue;
    const e = m.get(i.articleId) ?? { articleId: i.articleId, count: 0, won: 0 };
    e.count += 1;
    if (i.outcome === "won") e.won += 1;
    m.set(i.articleId, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || b.won - a.won);
}

/** どこで知ったかの内訳（多い順）。聞いていないものは unknown に数える */
export function bySource(list: Inquiry[]): { source: InquirySource; count: number; won: number }[] {
  return SOURCES.map((source) => {
    const hit = list.filter((i) => i.foundVia === source);
    return { source, count: hit.length, won: hit.filter((i) => i.outcome === "won").length };
  })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || SOURCES.indexOf(a.source) - SOURCES.indexOf(b.source));
}

/** 金額の入力（「5万」「50,000」「５００００」など）を円の数に。読めなければ null */
export function parseYen(input: string): number | null {
  const s = input.normalize("NFKC").replace(/[,，\s円]/g, "");
  if (!s) return null;
  const m = /^(\d+(?:\.\d+)?)(万)?$/.exec(s);
  if (!m) return null;
  const v = Math.round(Number(m[1]) * (m[2] ? 10000 : 1));
  return Number.isFinite(v) && v >= 0 && v <= 1_000_000_000 ? v : null;
}

export const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

/** 日本の今日（YYYY-MM-DD） */
export function todayJst(now = new Date()): string {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}
