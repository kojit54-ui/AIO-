// 記事を WordPress の下書きにする（有料オプション。WORDPRESS_POSTING=on のときだけ動く）。

import { type NextRequest, NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { wordpressEnabled } from "@/lib/wordpress/secret";
import { postArticleToWordPress } from "@/lib/wordpress/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const maxDuration = 60;

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured() || !wordpressEnabled()) return NextResponse.json({ code: "not_found", message: "まだ使えません" }, { status: 404 });
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ code: "invalid_input", message: "入力の内容を確認してください" }, { status: 400 });
  const r = await postArticleToWordPress({ user: await createServerSupabase(), admin: createAdminSupabase() }, { articleId: id });
  return r.ok ? NextResponse.json(r) : NextResponse.json({ code: r.code, message: r.message }, { status: r.status });
}
