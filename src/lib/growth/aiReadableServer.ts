// AIがホームページを読めるかを、実際にサイトを開いて調べる（サーバー側だけ）。aiReadable.ts の説明を参照。
// お客様が入れたURLを開くので、社内のアドレス（localhost・192.168.* など）には行かない。転送のたびに確かめる。
// ページの中身は記録もログもしない。

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { AI_BOTS, type AiReadableResult, hasNoindex, hasNosnippet, isAllowed, normalizeSiteUrl, parseRobots } from "./aiReadable";

const UA = "Mozilla/5.0 (compatible; AIOerabare-sitecheck/1.0)";
const MAX_BYTES = 600_000;

/** 社内・特別なアドレスか（ここには取りに行かない） */
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateAddress(v6.slice(7));
  return v6 === "::1" || v6 === "::" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe80");
}

async function safeHost(hostname: string): Promise<boolean> {
  if (!hostname.includes(".") || /^(localhost|.*\.local|.*\.internal)$/i.test(hostname)) return false;
  if (isIP(hostname)) return !isPrivateAddress(hostname);
  try {
    const addrs = await lookup(hostname, { all: true });
    return addrs.length > 0 && addrs.every((a) => !isPrivateAddress(a.address));
  } catch {
    return false;
  }
}

async function readLimited(res: Response): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => undefined);
  return new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
}

/** 転送を自分でたどりながら開く（転送先も社内アドレスでないか確かめる） */
async function safeFetch(url: string, doFetch: typeof fetch, signal: AbortSignal, checkHost: (h: string) => Promise<boolean>): Promise<{ res: Response; url: string } | null> {
  let current = url;
  for (let hop = 0; hop < 5; hop++) {
    const u = new URL(current);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && u.port !== "80" && u.port !== "443")) return null;
    if (!(await checkHost(u.hostname))) return null;
    const res = await doFetch(current, { redirect: "manual", signal, headers: { "user-agent": UA, accept: "text/html,text/plain,application/xml;q=0.9,*/*;q=0.5" } });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      await res.body?.cancel().catch(() => undefined);
      if (!loc) return null;
      current = new URL(loc, current).toString();
      continue;
    }
    return { res, url: current };
  }
  return null;
}

export async function checkAiReadable(input: string, deps: { fetch?: typeof fetch; resolveHost?: (h: string) => Promise<boolean> } = {}): Promise<{ ok: true; result: AiReadableResult } | { ok: false; message: string }> {
  const start = normalizeSiteUrl(input);
  if (!start) return { ok: false, message: "ホームページのURLを確かめてください（例：https://www.example.co.jp）" };
  const doFetch = deps.fetch ?? fetch;
  const checkHost = deps.resolveHost ?? safeHost;
  const signal = AbortSignal.timeout(20_000);
  const base: AiReadableResult = { url: start, pageOk: false, pageStatus: null, noindex: false, nosnippet: false, robots: "none", bots: [], sitemap: false, structuredData: false, isSample: false, checkedAt: new Date().toISOString() };
  try {
    const top = await safeFetch(start, doFetch, signal, checkHost);
    if (!top) return { ok: false, message: "このURLは調べられません。会社のホームページのURLを入れてください" };
    const html = top.res.ok ? await readLimited(top.res) : (await top.res.body?.cancel().catch(() => undefined), "");
    const origin = new URL(top.url).origin;
    const result: AiReadableResult = { ...base, url: `${origin}/`, pageOk: top.res.ok, pageStatus: top.res.status, noindex: hasNoindex(html, top.res.headers.get("x-robots-tag")), nosnippet: hasNosnippet(html, top.res.headers.get("x-robots-tag")), structuredData: /<script[^>]+application\/ld\+json/i.test(html) };

    const robotsRes = await safeFetch(`${origin}/robots.txt`, doFetch, signal, checkHost).catch(() => null);
    let robots = parseRobots("");
    if (!robotsRes) result.robots = "error";
    else if (robotsRes.res.ok) {
      robots = parseRobots(await readLimited(robotsRes.res));
      result.robots = "found";
    } else {
      await robotsRes.res.body?.cancel().catch(() => undefined);
      // 404 などは「置いていない」＝止めていない。500番台は読めない（Google はサイト全体を止めたと扱う）
      result.robots = robotsRes.res.status >= 500 ? "error" : "none";
    }
    result.bots = AI_BOTS.map((b) => ({ token: b.token, label: b.label, role: b.role, allowed: result.robots === "error" ? false : isAllowed(robots, b.token) }));

    const sitemapUrl = robots.sitemaps.find((s) => s.startsWith(origin)) ?? `${origin}/sitemap.xml`;
    const sm = await safeFetch(sitemapUrl, doFetch, signal, checkHost).catch(() => null);
    if (sm) {
      result.sitemap = sm.res.ok;
      await sm.res.body?.cancel().catch(() => undefined);
    }
    if (!result.sitemap && robots.sitemaps.length) result.sitemap = true;
    return { ok: true, result };
  } catch (e) {
    console.error("site check failed", { reason: e instanceof Error ? e.name : "other" });
    return { ok: false, message: "ホームページを開けませんでした。URLを確かめて、少し待ってからもう一度お試しください" };
  }
}
