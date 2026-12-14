// WordPress への直接投稿（サーバー側だけで使う）。API の入口（/api/organizations/[id]/wordpress、/api/articles/[id]/wordpress）から呼ぶ。
// 会社の人かどうかは利用者のセッションで確かめ、保存と投稿はサーバー（service role）が行う。パスワードは暗号にして保存する。

import type { SupabaseClient } from "@supabase/supabase-js";
import { blocksToHtml, metaDescription } from "@/lib/exportText";
import type { Block } from "@/types/domain";
import { WpError, normalizeWpSite, saveWordPressDraft, verifyWordPress, wpAuthHeader } from "./client";
import { openSecret, sealSecret } from "./secret";

type Fail = { ok: false; status: number; code: string; message: string };
const fail = (status: number, code: string, message: string): Fail => ({ ok: false, status, code, message });

function describe(e: unknown): string {
  if (e instanceof WpError) return e.message;
  console.error("wordpress_failed", e instanceof Error ? e.name : "unknown");
  return "WordPress に送れませんでした。少し待ってからもう一度お試しください";
}

async function requireClient(db: SupabaseClient, orgId: string): Promise<Fail | { userId: string }> {
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return fail(401, "session_expired", "ログインの有効期限が切れました");
  const { data: m } = await db.from("memberships").select("role").eq("user_id", auth.user.id).eq("organization_id", orgId).is("revoked_at", null).maybeSingle();
  if (!m || m.role !== "client_member") return fail(403, "forbidden", "この会社の設定を変える権限がありません");
  return { userId: auth.user.id };
}

/** サイト・ユーザー名・アプリケーションパスワードを確かめてから保存する。つながらなければ保存しない */
export async function connectWordPress(deps: { user: SupabaseClient; admin: SupabaseClient }, req: { organizationId: string; siteUrl: string; username: string; appPassword: string }) {
  const who = await requireClient(deps.user, req.organizationId);
  if ("ok" in who) return who;
  const site = normalizeWpSite(req.siteUrl);
  if (!site) return fail(400, "invalid_input", "サイトのアドレスを確かめてください（例：https://example.jp）");
  if (!req.username.trim() || req.appPassword.replace(/\s+/g, "").length < 16) return fail(400, "invalid_input", "ユーザー名と、アプリケーションパスワード（24文字）を入れてください");
  try {
    const me = await verifyWordPress(site, wpAuthHeader(req.username, req.appPassword));
    const now = new Date().toISOString();
    const { error } = await deps.admin.from("wordpress_links").upsert({ organization_id: req.organizationId, site_url: site, username: req.username.trim(), secret_sealed: sealSecret(req.appPassword.replace(/\s+/g, "")), verified_at: now, last_error: null, updated_at: now });
    if (error) throw error;
    return { ok: true as const, site, name: me.name };
  } catch (e) {
    return fail(400, e instanceof WpError ? e.code : "failed", describe(e));
  }
}

export async function disconnectWordPress(deps: { user: SupabaseClient; admin: SupabaseClient }, req: { organizationId: string }) {
  const who = await requireClient(deps.user, req.organizationId);
  if ("ok" in who) return who;
  await deps.admin.from("wordpress_links").delete().eq("organization_id", req.organizationId);
  return { ok: true as const };
}

/** いまの記事（表示中の保存）を、WordPress の下書きにする。2回目からは同じ下書きを上書きする */
export async function postArticleToWordPress(deps: { user: SupabaseClient; admin: SupabaseClient }, req: { articleId: string }) {
  const { data: article } = await deps.admin.from("articles").select("id, organization_id, current_version_id").eq("id", req.articleId).maybeSingle();
  if (!article) return fail(404, "not_found", "記事が見つかりません");
  const who = await requireClient(deps.user, article.organization_id as string);
  if ("ok" in who) return who;
  if (!article.current_version_id) return fail(400, "invalid_input", "まだ本文がありません");
  const [{ data: link }, { data: version }, { data: prev }] = await Promise.all([
    deps.admin.from("wordpress_links").select("site_url, username, secret_sealed").eq("organization_id", article.organization_id).maybeSingle(),
    deps.admin.from("article_versions").select("title, body").eq("id", article.current_version_id).maybeSingle(),
    deps.admin.from("wordpress_posts").select("wp_post_id").eq("article_id", article.id).maybeSingle(),
  ]);
  if (!link) return fail(400, "not_connected", "先に WordPress とつないでください");
  if (!version) return fail(404, "not_found", "記事が見つかりません");
  const blocks = (version.body ?? []) as Block[];
  try {
    const auth = wpAuthHeader(link.username as string, openSecret(link.secret_sealed as string));
    const input = { title: version.title as string, html: blocksToHtml(blocks), excerpt: metaDescription(blocks) };
    let saved;
    try {
      saved = await saveWordPressDraft(link.site_url as string, auth, input, (prev?.wp_post_id as number | undefined) ?? null);
    } catch (e) {
      // WordPress 側で消されていたら、新しく作り直す
      if (!(e instanceof WpError && e.code === "no_api" && prev)) throw e;
      saved = await saveWordPressDraft(link.site_url as string, auth, input, null);
    }
    const now = new Date().toISOString();
    await deps.admin.from("wordpress_posts").upsert({ article_id: article.id, organization_id: article.organization_id, wp_post_id: saved.id, edit_url: saved.editUrl, link: saved.link, posted_at: now, posted_by: who.userId });
    await deps.admin.from("wordpress_links").update({ last_error: null, updated_at: now }).eq("organization_id", article.organization_id);
    return { ok: true as const, editUrl: saved.editUrl, link: saved.link };
  } catch (e) {
    const message = describe(e);
    await deps.admin.from("wordpress_links").update({ last_error: message, updated_at: new Date().toISOString() }).eq("organization_id", article.organization_id);
    return fail(400, e instanceof WpError ? e.code : "failed", message);
  }
}
