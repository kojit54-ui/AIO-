// AIがホームページを読めるかの点検（2026-12-19、docs/COMPETITOR_RESEARCH.md）。ホームのしおり通信から呼ぶ。
// AIは使わない。会社の人だけが使える（RLS で会社が読めるかを確かめる）。結果は記録しない。

import { type NextRequest, NextResponse } from "next/server";
import { checkAiReadable } from "@/lib/growth/aiReadableServer";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";

export const maxDuration = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ code: "not_found", message: "検証環境・本番環境で使います" }, { status: 404 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { siteUrl?: unknown } | null;
  if (!UUID.test(id) || typeof body?.siteUrl !== "string" || body.siteUrl.length > 300) return NextResponse.json({ code: "invalid_input", message: "入力の内容を確認してください" }, { status: 400 });
  const db = await createServerSupabase();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return NextResponse.json({ code: "session_expired", message: "ログインの有効期限が切れました" }, { status: 401 });
  const { data: org } = await db.from("organizations").select("id").eq("id", id).maybeSingle();
  if (!org) return NextResponse.json({ code: "not_found", message: "会社が見つかりません" }, { status: 404 });
  const r = await checkAiReadable(body.siteUrl);
  return r.ok ? NextResponse.json({ result: r.result }) : NextResponse.json({ code: "invalid_input", message: r.message }, { status: 400 });
}
