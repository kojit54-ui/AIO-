// WordPress に記事を下書きで送る（有料オプション。2026-12-14 田村さん「WordPressに直接投稿するも課金に。裏で開発を」）。
// WordPress の REST API（/wp-json/wp/v2）と「アプリケーションパスワード」を使う。ログインのパスワードは預からない。
// 送るのは下書きだけ。公開ボタンは、お客様が WordPress の画面で見て押す。

export class WpError extends Error {
  constructor(
    readonly code: "invalid_site" | "auth" | "no_api" | "unreachable" | "rejected",
    message: string,
  ) {
    super(message);
  }
}

const PRIVATE_HOST = /^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i;
const IP_HOST = /^(\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:]+\])$/i;

/**
 * サイトのアドレスを https の入口（例：https://example.jp または https://example.jp/blog）にそろえる。
 * サーバーから外へつなぐので、https・ふつうのドメイン名だけを通す（IPアドレス・社内向けの名前は断る）
 */
export function normalizeWpSite(input: string): string | null {
  let raw = input.trim();
  if (!raw) return null;
  if (!/^[a-z]+:\/\//i.test(raw)) raw = `https://${raw}`;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  const host = u.hostname;
  if (!host.includes(".") || PRIVATE_HOST.test(host) || IP_HOST.test(host)) return null;
  // 管理画面や REST API のアドレスを貼られても、サイトの入口に戻す
  const path = u.pathname.replace(/\/(wp-admin|wp-json|wp-login\.php).*$/, "").replace(/\/+$/, "");
  return `https://${host}${path}`;
}

/** アプリケーションパスワードは「abcd efgh ...」と空白入りで表示されるので、空白を外す */
export function wpAuthHeader(username: string, appPassword: string): string {
  const pass = appPassword.replace(/\s+/g, "");
  return `Basic ${Buffer.from(`${username.trim()}:${pass}`, "utf8").toString("base64")}`;
}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

async function call(fetchImpl: FetchLike, url: string, init: RequestInit): Promise<unknown> {
  let res: Response;
  try {
    // 転送先には付いていかない（認証の情報をほかのサイトへ送らない）
    res = await fetchImpl(url, { ...init, redirect: "manual", signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new WpError("unreachable", "サイトにつながりませんでした。アドレスを確かめてください");
  }
  if (res.status === 401 || res.status === 403) throw new WpError("auth", "ユーザー名か、アプリケーションパスワードが違います");
  if (res.status === 404 || (res.status >= 300 && res.status < 400)) throw new WpError("no_api", "WordPress の投稿の窓口が見つかりません。アドレスがWordPressのサイトか確かめてください");
  if (!res.ok) throw new WpError("rejected", "WordPress に断られました。少し待ってからもう一度お試しください");
  try {
    return await res.json();
  } catch {
    throw new WpError("no_api", "WordPress の投稿の窓口が見つかりません。アドレスがWordPressのサイトか確かめてください");
  }
}

/** つながるか確かめる。投稿できる人かどうかも見る */
export async function verifyWordPress(site: string, auth: string, fetchImpl: FetchLike = fetch): Promise<{ name: string }> {
  const me = (await call(fetchImpl, `${site}/wp-json/wp/v2/users/me?context=edit`, { headers: { authorization: auth, accept: "application/json" } })) as { name?: unknown; capabilities?: Record<string, unknown> };
  if (me.capabilities && me.capabilities.edit_posts !== true) throw new WpError("auth", "このユーザーは記事を書く権限がありません。「投稿者」以上のユーザーでお試しください");
  return { name: typeof me.name === "string" ? me.name : "" };
}

export interface WpDraftInput {
  title: string;
  html: string;
  excerpt: string;
}

/** 下書きを作る。前に送った記事なら、その下書きを上書きする（同じ記事が2つできないように） */
export async function saveWordPressDraft(site: string, auth: string, input: WpDraftInput, existingId: number | null, fetchImpl: FetchLike = fetch): Promise<{ id: number; link: string; editUrl: string }> {
  const url = existingId ? `${site}/wp-json/wp/v2/posts/${existingId}` : `${site}/wp-json/wp/v2/posts`;
  const body = existingId ? { title: input.title, content: input.html, excerpt: input.excerpt } : { title: input.title, content: input.html, excerpt: input.excerpt, status: "draft" };
  const post = (await call(fetchImpl, url, { method: "POST", headers: { authorization: auth, "content-type": "application/json", accept: "application/json" }, body: JSON.stringify(body) })) as { id?: unknown; link?: unknown };
  if (typeof post.id !== "number") throw new WpError("rejected", "WordPress に断られました。少し待ってからもう一度お試しください");
  return { id: post.id, link: typeof post.link === "string" ? post.link : "", editUrl: `${site}/wp-admin/post.php?post=${post.id}&action=edit` };
}
