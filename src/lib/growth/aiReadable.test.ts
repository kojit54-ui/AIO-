import { describe, expect, it } from "vitest";
import { hasNoindex, hasNosnippet, isAllowed, normalizeSiteUrl, parseRobots, readableAdvice, requestToWebCompany, sampleReadable } from "./aiReadable";
import { checkAiReadable, isPrivateAddress } from "./aiReadableServer";
import { frequentSources } from "./mentionQuestions";

describe("robots.txt の読み方", () => {
  it("名前つきのまとまりがあれば、* より優先する", () => {
    const r = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n");
    expect(isAllowed(r, "OAI-SearchBot")).toBe(true);
    expect(isAllowed(r, "Googlebot")).toBe(false);
  });
  it("空の Disallow は何も止めない。robots.txt が空なら全部読める", () => {
    expect(isAllowed(parseRobots("User-agent: *\nDisallow:\n"), "Googlebot")).toBe(true);
    expect(isAllowed(parseRobots(""), "PerplexityBot")).toBe(true);
  });
  it("複数の User-agent を並べたまとまりと、大文字小文字の違い", () => {
    const r = parseRobots("User-agent: GPTBot\nuser-agent: claude-searchbot\nDisallow: /\n# コメント\nSitemap: https://ex.co.jp/sitemap.xml");
    expect(isAllowed(r, "GPTBot")).toBe(false);
    expect(isAllowed(r, "Claude-SearchBot")).toBe(false);
    expect(isAllowed(r, "OAI-SearchBot")).toBe(true);
    expect(r.sitemaps).toEqual(["https://ex.co.jp/sitemap.xml"]);
  });
  it("長く一致した決まりが勝ち、同じ長さなら読んでよいが勝つ", () => {
    const r = parseRobots("User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\nDisallow: /*.pdf$\n");
    expect(isAllowed(r, "Googlebot", "/")).toBe(true);
    expect(isAllowed(r, "Googlebot", "/wp-admin/x")).toBe(false);
    expect(isAllowed(r, "Googlebot", "/wp-admin/admin-ajax.php")).toBe(true);
    expect(isAllowed(r, "Googlebot", "/a.pdf")).toBe(false);
  });
});

describe("noindex とURL", () => {
  it("meta robots と X-Robots-Tag の noindex を見つける", () => {
    expect(hasNoindex('<meta name="robots" content="noindex, nofollow">', null)).toBe(true);
    expect(hasNoindex("<meta content='index' name='robots'>", null)).toBe(false);
    expect(hasNoindex("", "noindex")).toBe(true);
    expect(hasNoindex('<meta name="robots" content="max-snippet:-1">', null)).toBe(false);
    expect(hasNosnippet('<meta name="robots" content="index, nosnippet">', null)).toBe(true);
  });
  it("URLを整える。ポートやID・パスワード付きは断る", () => {
    expect(normalizeSiteUrl("www.example.co.jp/company")).toBe("https://www.example.co.jp/");
    expect(normalizeSiteUrl("sc-domain:example.co.jp")).toBe("https://example.co.jp/");
    expect(normalizeSiteUrl("http://localhost:3000")).toBeNull();
    expect(normalizeSiteUrl("https://a:b@example.com")).toBeNull();
    expect(normalizeSiteUrl("ftp://example.com")).toBeNull();
  });
  it("社内のアドレスを見分ける", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.1", "172.20.0.1", "169.254.169.254", "::1", "fd00::1", "::ffff:10.0.0.1"]) expect(isPrivateAddress(ip)).toBe(true);
    for (const ip of ["8.8.8.8", "203.0.113.5", "2001:4860::1"]) expect(isPrivateAddress(ip)).toBe(false);
  });
});

describe("社長に伝えるやること", () => {
  it("検索用が止まっていれば、制作会社への文を出す。学習用だけなら出さない", () => {
    const blocked = sampleReadable("https://ex.co.jp/");
    expect(readableAdvice(blocked)[0].tone).toBe("warn");
    expect(requestToWebCompany(blocked)).toContain("OAI-SearchBot");
    const ok = { ...blocked, bots: blocked.bots.map((b) => ({ ...b, allowed: b.role === "search" })) };
    expect(readableAdvice(ok)[0].tone).toBe("ok");
    expect(requestToWebCompany(ok)).toBeNull();
  });
});

function fakeFetch(pages: Record<string, { status: number; body?: string; headers?: Record<string, string> }>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const p = pages[String(input)] ?? { status: 404 };
    return new Response(p.body ?? "", { status: p.status, headers: p.headers });
  }) as typeof fetch;
}

describe("サイトを開いて調べる", () => {
  const publicHost = async (h: string) => h !== "evil.internal.example";
  it("転送をたどり、robots.txt と地図を見る", async () => {
    const r = await checkAiReadable("ex.co.jp", {
      resolveHost: publicHost,
      fetch: fakeFetch({
        "https://ex.co.jp/": { status: 301, headers: { location: "https://www.ex.co.jp/" } },
        "https://www.ex.co.jp/": { status: 200, body: '<html><script type="application/ld+json">{}</script></html>' },
        "https://www.ex.co.jp/robots.txt": { status: 200, body: "User-agent: PerplexityBot\nDisallow: /\nSitemap: https://www.ex.co.jp/wp-sitemap.xml" },
        "https://www.ex.co.jp/wp-sitemap.xml": { status: 200 },
      }),
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.result.url).toBe("https://www.ex.co.jp/");
    expect(r.result.structuredData).toBe(true);
    expect(r.result.sitemap).toBe(true);
    expect(r.result.bots.find((b) => b.token === "PerplexityBot")?.allowed).toBe(false);
    expect(r.result.bots.find((b) => b.token === "Googlebot")?.allowed).toBe(true);
  });
  it("社内のアドレスへの転送は開かない", async () => {
    const r = await checkAiReadable("https://ex.co.jp", { resolveHost: publicHost, fetch: fakeFetch({ "https://ex.co.jp/": { status: 302, headers: { location: "https://evil.internal.example/" } } }) });
    expect(r.ok).toBe(false);
  });
  it("robots.txt が500番台なら、読めないと扱う", async () => {
    const r = await checkAiReadable("https://ex.co.jp", { resolveHost: publicHost, fetch: fakeFetch({ "https://ex.co.jp/": { status: 200, body: "" }, "https://ex.co.jp/robots.txt": { status: 503 } }) });
    expect(r.ok && r.result.robots).toBe("error");
    expect(r.ok && r.result.bots.every((b) => !b.allowed)).toBe(true);
  });
});

describe("AIがよく参考にしているサイト", () => {
  const m = (question: string, urls: string[], isSample = false) => ({ question, isSample, createdAt: "2026-12-01T00:00:00Z", sources: urls.map((url) => ({ url, title: "" })) });
  it("2回以上のものを多い順に。自分のサイトとサンプルは除く", () => {
    const list = frequentSources(
      [m("q1", ["https://www.kumiai.or.jp/a", "https://own.co.jp/x", "https://www.kumiai.or.jp/b"]), m("q2", ["https://kumiai.or.jp/c", "https://once.jp/"]), m("q3", ["https://own.co.jp/y"]), m("s", ["https://once.jp/"], true)],
      ["https://own.co.jp/"],
    );
    expect(list.map((x) => [x.domain, x.count])).toEqual([["kumiai.or.jp", 2]]);
  });
});
