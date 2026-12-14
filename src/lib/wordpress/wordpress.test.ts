import { afterEach, describe, expect, it, vi } from "vitest";
import { WpError, normalizeWpSite, saveWordPressDraft, verifyWordPress, wpAuthHeader } from "./client";
import { openSecret, sealSecret, wordpressEnabled } from "./secret";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("normalizeWpSite", () => {
  it("https のふつうのドメインだけ通し、管理画面のアドレスはサイトの入口に戻す", () => {
    expect(normalizeWpSite("example.jp")).toBe("https://example.jp");
    expect(normalizeWpSite("https://example.jp/blog/wp-admin/post-new.php")).toBe("https://example.jp/blog");
    expect(normalizeWpSite("https://example.jp/wp-json/wp/v2")).toBe("https://example.jp");
  });
  it("http・IPアドレス・社内向けの名前・ポート・ユーザー情報は断る（サーバーから外へつなぐため）", () => {
    for (const bad of ["http://example.jp", "https://127.0.0.1", "https://localhost", "https://intra.local", "https://example.jp:8080", "https://a:b@example.jp", "https://[::1]", ""]) {
      expect(normalizeWpSite(bad)).toBeNull();
    }
  });
});

describe("wpAuthHeader", () => {
  it("アプリケーションパスワードの空白を外して Basic にする", () => {
    expect(wpAuthHeader("shacho", "abcd efgh ijkl")).toBe(`Basic ${Buffer.from("shacho:abcdefghijkl").toString("base64")}`);
  });
});

describe("WordPress へのつなぎ", () => {
  it("確かめるときは users/me を見て、記事を書けない人は断る", async () => {
    const f = vi.fn<(u: string, i: RequestInit) => Promise<Response>>(async () => json(200, { name: "社長", capabilities: { edit_posts: true } }));
    await expect(verifyWordPress("https://example.jp", "Basic x", f)).resolves.toEqual({ name: "社長" });
    expect(f.mock.calls[0][0]).toBe("https://example.jp/wp-json/wp/v2/users/me?context=edit");
    expect((f.mock.calls[0][1] as RequestInit).redirect).toBe("manual");
    const g = vi.fn<(u: string, i: RequestInit) => Promise<Response>>(async () => json(200, { name: "購読者", capabilities: { edit_posts: false } }));
    await expect(verifyWordPress("https://example.jp", "Basic x", g)).rejects.toMatchObject({ code: "auth" });
  });
  it("401は「パスワードが違う」、404や転送は「窓口が見つからない」、つながらないときは「つながらない」", async () => {
    await expect(verifyWordPress("https://example.jp", "Basic x", async () => json(401, {}))).rejects.toMatchObject({ code: "auth" });
    await expect(verifyWordPress("https://example.jp", "Basic x", async () => new Response("", { status: 404 }))).rejects.toMatchObject({ code: "no_api" });
    await expect(verifyWordPress("https://example.jp", "Basic x", async () => new Response("", { status: 301 }))).rejects.toMatchObject({ code: "no_api" });
    await expect(
      verifyWordPress("https://example.jp", "Basic x", async () => {
        throw new TypeError("fetch failed");
      }),
    ).rejects.toBeInstanceOf(WpError);
  });
  it("初めては下書き（draft）で作り、2回目は同じ下書きを上書きする（公開はしない）", async () => {
    const f = vi.fn<(u: string, i: RequestInit) => Promise<Response>>(async () => json(201, { id: 42, link: "https://example.jp/?p=42" }));
    const r = await saveWordPressDraft("https://example.jp", "Basic x", { title: "T", html: "<p>本文</p>", excerpt: "説明" }, null, f);
    expect(r).toEqual({ id: 42, link: "https://example.jp/?p=42", editUrl: "https://example.jp/wp-admin/post.php?post=42&action=edit" });
    expect(f.mock.calls[0][0]).toBe("https://example.jp/wp-json/wp/v2/posts");
    expect(JSON.parse((f.mock.calls[0][1] as RequestInit).body as string)).toEqual({ title: "T", content: "<p>本文</p>", excerpt: "説明", status: "draft" });
    await saveWordPressDraft("https://example.jp", "Basic x", { title: "T2", html: "", excerpt: "" }, 42, f);
    expect(f.mock.calls[1][0]).toBe("https://example.jp/wp-json/wp/v2/posts/42");
    expect(JSON.parse((f.mock.calls[1][1] as RequestInit).body as string).status).toBeUndefined();
  });
});

describe("パスワードの暗号", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("暗号にして戻せる。鍵が違えば戻せない。鍵が無ければ止まっている", () => {
    vi.stubEnv("WORDPRESS_SECRET_KEY", Buffer.alloc(32, 1).toString("base64"));
    const sealed = sealSecret("abcd1234efgh5678");
    expect(sealed).not.toContain("abcd1234");
    expect(openSecret(sealed)).toBe("abcd1234efgh5678");
    vi.stubEnv("WORDPRESS_SECRET_KEY", Buffer.alloc(32, 2).toString("base64"));
    expect(() => openSecret(sealed)).toThrow();
    vi.stubEnv("WORDPRESS_POSTING", "");
    expect(wordpressEnabled()).toBe(false);
    vi.stubEnv("WORDPRESS_POSTING", "on");
    expect(wordpressEnabled()).toBe(true);
    vi.stubEnv("WORDPRESS_SECRET_KEY", "");
    expect(wordpressEnabled()).toBe(false);
  });
});
