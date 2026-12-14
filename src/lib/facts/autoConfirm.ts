// 「確かめてほしいところ」のうち、お客様が自分で答えた数字そのままの所は、はじめから確認済みにする（2026-12-13 お客様役の通し）。
// 自分で答えた価格・日数・件数まで25か所「確かめてください」と出て、どこが本当に危ないのか分からなかった。
// AIが補った数字・お客様の名前は、これまでどおりお客様に確かめてもらう。

const UNITS = "万円|円|営業日|日間|日|週間|か月|ヶ月|カ月|年|個|件|点|人|名|台|社|mm|ミリ|㎜|cm|センチ|kg|キロ|%|％|時間|分|回|本|枚|ロット";
const TOKEN = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${UNITS})?`, "g");

/** 全角の数字・記号を半角に、桁区切りのカンマを外す */
function normalize(s: string): string {
  return s
    .replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/(\d)[,，](?=\d{3})/g, "$1");
}

/** 文の中の「数字＋単位」。単位が無い数字は数字だけ */
export function numberTokens(text: string): string[] {
  const out: string[] = [];
  for (const m of normalize(text).matchAll(TOKEN)) out.push(m[2] ? `${m[1]}${m[2].replace("％", "%").replace("ヶ月", "か月").replace("カ月", "か月")}` : m[1]);
  return out;
}

/**
 * 確かめる所の抜き出し（excerpt）の数字が、すべてお客様の答えにあるか。
 * 数字が1つも無いもの・お客様の名前は自動では確かめない
 */
export function fromCustomerAnswers(check: { excerpt: string; kind: string }, sources: string[]): boolean {
  if (check.kind === "customer_name") return false;
  const nums = numberTokens(check.excerpt);
  if (!nums.length) return false;
  const have = new Set(numberTokens(sources.join("\n")));
  const bare = new Set([...have].map((t) => t.replace(/[^\d.]+$/, "")));
  return nums.every((t) => have.has(t) || (/^\d+(\.\d+)?$/.test(t) && bare.has(t)));
}

/** 保存する行。答えのとおりの所は確認済み（location に auto の印）にする */
export function factRows<T extends { excerpt: string; kind: string }>(checks: T[], sources: string[]): (T & { status?: "confirmed"; location?: { auto: "answers" } })[] {
  return checks.map((c) => (fromCustomerAnswers(c, sources) ? { ...c, status: "confirmed" as const, location: { auto: "answers" as const } } : c));
}
