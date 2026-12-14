// 見出し案・本文の生成。画面（src/lib/remote/backend.ts）から呼ぶ。AIのキーはサーバーの環境変数だけにある。

import { type NextRequest, NextResponse } from "next/server";
import { getAiSetup } from "@/lib/ai/config";
import { sampleTextProvider } from "@/lib/ai/providers/sample";
import { runGeneration } from "@/lib/generation/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { MAX_HEADINGS } from "@/lib/limits";
import { siteOrigin } from "@/lib/auth/origin";
import { sendMail } from "@/lib/newsletter/send";

/**
 * 本文ができたらメールで知らせる（2026-12-13 お客様役の通し「4分は現場から呼ばれる長さ。できたら知らせてほしい」）。
 * 画面を閉じても続くので、戻る先のリンクを送る。本文はメールに入れない。送れなくても生成の結果は変えない
 */
async function notifyBodyReady(user: Awaited<ReturnType<typeof createServerSupabase>>, articleId: string, origin: string) {
  try {
    const { data } = await user.auth.getUser();
    const to = data.user?.email;
    if (!to) return;
    const url = `${origin}/articles/${encodeURIComponent(articleId)}`;
    await sendMail({
      to,
      subject: "記事の本文ができました",
      text: `記事の本文ができあがりました。\n下のリンクから読んで、ブログに載せる前のチェックに進めます。\n${url}\n\nしおり`,
      html: `<p>記事の本文ができあがりました。</p><p>下のリンクから読んで、ブログに載せる前のチェックに進めます。</p><p><a href="${url}">記事を開く</a></p><p>しおり</p>`,
    });
  } catch {
    console.error("body ready mail failed");
  }
}

// AIの応答を待つため、関数の実行時間を長めにとる（Vercel の上限内）
export const maxDuration = 300;

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ code: "not_found", message: "検証環境・本番環境で使います" }, { status: 404 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { kind?: unknown; headings?: unknown; idempotencyKey?: unknown } | null;
  const kind = body?.kind;
  const headings = Array.isArray(body?.headings) ? body.headings.filter((h): h is string => typeof h === "string") : [];
  const idempotencyKey = typeof body?.idempotencyKey === "string" ? body.idempotencyKey : "";
  // 上限を超えた見出しは黙って捨てず、断る（画像の枠と食い違わないように）
  if ((kind !== "outline" && kind !== "body") || !idempotencyKey || headings.length > MAX_HEADINGS) {
    return NextResponse.json({ code: "invalid_input", message: "入力の内容を確認してください" }, { status: 400 });
  }

  // 役割ごとに提供元を選ぶ：書き手（OUTLINE_PROVIDER・BODY_PROVIDER）、点検（REVIEW_PROVIDER）、画像の提案（IMAGE_IDEA_PROVIDER）
  const setup = getAiSetup();
  const provider = setup.textFor(kind);
  const roles = { reviewer: setup.textFor("review"), imageIdeas: setup.textFor("images") };
  const user = await createServerSupabase();
  const origin = await siteOrigin();
  const result = await runGeneration(
    { user, admin: createAdminSupabase(), provider, isSample: provider === sampleTextProvider, roles },
    { articleId: id, kind, headings, idempotencyKey },
  );
  if (result.ok && kind === "body") await notifyBodyReady(user, id, origin);
  return result.ok
    ? NextResponse.json({ versionId: result.versionId })
    : NextResponse.json({ code: result.code, message: result.message }, { status: result.status });
}
