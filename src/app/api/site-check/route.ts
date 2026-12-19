// 入口ページの「登録なしの無料点検」（2026-12-19 田村さん「この案で作り込む」）。ログインしていない人も呼ぶ。
// 中身はログイン後の点検（organizations/[id]/site-check）と同じ。AIは使わず、結果もURLも記録しない。
// 行き過ぎないように：同じサイトからだけ、大きさの上限、ロボットよけ（見えない欄）、1人1時間10回・全体300回まで。

import { type NextRequest, NextResponse } from "next/server";
import { checkAiReadable } from "@/lib/growth/aiReadableServer";
import { normalizeSiteUrl, sampleReadable } from "@/lib/growth/aiReadable";
import { createCheckLimiter } from "@/lib/growth/publicCheckLimit";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const maxDuration = 30;

const MAX_BODY_BYTES = 1_000;
const allow = createCheckLimiter();

function sameSite(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  } catch {
    return false;
  }
}

function clientIp(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request: NextRequest) {
  if (!sameSite(request)) return NextResponse.json({ code: "forbidden", message: "このページからお試しください" }, { status: 403 });
  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ code: "too_large", message: "入力の内容を確認してください" }, { status: 413 });
  let body: { siteUrl?: unknown; website?: unknown } | null = null;
  try {
    body = JSON.parse(raw) as { siteUrl?: unknown; website?: unknown };
  } catch {
    body = null;
  }
  if (typeof body?.siteUrl !== "string" || body.siteUrl.length > 300 || body.website) return NextResponse.json({ code: "invalid_input", message: "ホームページのURLを確かめてください（例：https://www.example.co.jp）" }, { status: 400 });
  // 試作（Supabase 未設定）の環境では外のサイトを開かず、見本を返す
  if (!isSupabaseConfigured()) {
    const url = normalizeSiteUrl(body.siteUrl);
    return url ? NextResponse.json({ result: sampleReadable(url) }) : NextResponse.json({ code: "invalid_input", message: "ホームページのURLを確かめてください（例：https://www.example.co.jp）" }, { status: 400 });
  }
  if (!allow(clientIp(request))) return NextResponse.json({ code: "rate_limited", message: "続けて調べすぎました。1時間ほどあけて、もう一度お試しください" }, { status: 429 });
  const r = await checkAiReadable(body.siteUrl);
  return r.ok ? NextResponse.json({ result: r.result }) : NextResponse.json({ code: "invalid_input", message: r.message }, { status: 400 });
}
