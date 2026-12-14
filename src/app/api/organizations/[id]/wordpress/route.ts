// WordPress とつなぐ・外す（有料オプション。WORDPRESS_POSTING=on のときだけ動く）。

import { type NextRequest, NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { wordpressEnabled } from "@/lib/wordpress/secret";
import { connectWordPress, disconnectWordPress } from "@/lib/wordpress/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const off = () => NextResponse.json({ code: "not_found", message: "まだ使えません" }, { status: 404 });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured() || !wordpressEnabled()) return off();
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { siteUrl?: unknown; username?: unknown; appPassword?: unknown } | null;
  if (!UUID.test(id) || typeof body?.siteUrl !== "string" || typeof body.username !== "string" || typeof body.appPassword !== "string") {
    return NextResponse.json({ code: "invalid_input", message: "入力の内容を確認してください" }, { status: 400 });
  }
  const r = await connectWordPress({ user: await createServerSupabase(), admin: createAdminSupabase() }, { organizationId: id, siteUrl: body.siteUrl, username: body.username, appPassword: body.appPassword });
  return r.ok ? NextResponse.json(r) : NextResponse.json({ code: r.code, message: r.message }, { status: r.status });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured() || !wordpressEnabled()) return off();
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ code: "invalid_input", message: "入力の内容を確認してください" }, { status: 400 });
  const r = await disconnectWordPress({ user: await createServerSupabase(), admin: createAdminSupabase() }, { organizationId: id });
  return r.ok ? NextResponse.json(r) : NextResponse.json({ code: r.code, message: r.message }, { status: r.status });
}
