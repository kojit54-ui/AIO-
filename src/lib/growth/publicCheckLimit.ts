// 入口ページの「登録なしの無料点検」の回数の上限（2026-12-19 田村さん「この案で作り込む」）。
// AIは使わないので費用はかからないが、外のサイトを開く処理なので、同じ人の連打と全体の使いすぎを止める。
// 表を増やさないよう、サーバーの中だけで数える（サーバーが入れ替わると数え直しになるが、目的は連打よけなので十分）。

export const PUBLIC_CHECK_PER_IP_PER_HOUR = 10;
export const PUBLIC_CHECK_TOTAL_PER_HOUR = 300;

const HOUR = 60 * 60 * 1000;

export function createCheckLimiter(perIp = PUBLIC_CHECK_PER_IP_PER_HOUR, total = PUBLIC_CHECK_TOTAL_PER_HOUR) {
  const hits = new Map<string, number[]>();
  let all: number[] = [];
  return function allow(ip: string, now = Date.now()): boolean {
    const since = now - HOUR;
    all = all.filter((t) => t > since);
    const mine = (hits.get(ip) ?? []).filter((t) => t > since);
    if (mine.length >= perIp || all.length >= total) {
      hits.set(ip, mine);
      return false;
    }
    mine.push(now);
    all.push(now);
    hits.set(ip, mine);
    // 古い人の記録を捨てて、覚える量を増やしすぎない
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => t > since)) hits.delete(k);
    return true;
  };
}
