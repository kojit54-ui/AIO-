// 資料請求（/shiryo）を受け付けて、資料のメールを送る（docs/DECISIONS.md 2026-12-23）。ログインしていない人も呼ぶ。
// 行き過ぎないように：同じサイトからだけ、大きさの上限、ロボットよけ（見えない欄・開いてすぐの送信）、同じメールは1行、
// 同じメールへの資料のメールは10分に1回まで。メールアドレスや本文はログに出さない。

import { type NextRequest, NextResponse } from "next/server";
import { COMPANY } from "@/lib/about";
import { siteOrigin } from "@/lib/auth/origin";
import { normalizeLead } from "@/lib/leads/form";
import { LEAD_DOC_PATH, adminNoticeMail, documentMail } from "@/lib/leads/mail";
import { leadUnsubscribeUrl } from "@/lib/leads/sign";
import { sendMail } from "@/lib/newsletter/send";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const MAX_BODY_BYTES = 4_000;
const MIN_ELAPSED_MS = 2_000;
const RESEND_AFTER_MS = 10 * 60_000;

function sameSite(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!sameSite(request)) return NextResponse.json({ code: "forbidden" }, { status: 403 });
  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ code: "too_large" }, { status: 413 });
  let body: Record<string, unknown> | null = null;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    body = null;
  }
  const lead = normalizeLead(body);
  if (!lead.ok) return NextResponse.json({ code: "invalid", field: lead.field }, { status: 400 });
  // ロボットよけ。ロボットには成功と同じ答えを返す
  const elapsed = Date.now() - Number(body?.startedAt ?? 0);
  if (body?.website || !Number.isFinite(elapsed) || elapsed < MIN_ELAPSED_MS) return NextResponse.json({ ok: true, docUrl: LEAD_DOC_PATH });
  if (!isSupabaseConfigured()) return NextResponse.json({ code: "not_configured" }, { status: 503 });

  const v = lead.value;
  const admin = createAdminSupabase();
  const fields = { company: v.company, name: v.name, industry: v.industry, employees: v.employees, interest: v.interest, source: v.source, mail_opt_in: v.mailOptIn };
  const { data: existing, error: readError } = await admin.from("lead_requests").select("id, updated_at, request_count").eq("email", v.email).maybeSingle();
  if (readError) {
    console.error("lead read failed", readError.code);
    return NextResponse.json({ code: "unavailable" }, { status: 503 });
  }
  let id: string;
  let sendDoc = true;
  if (existing) {
    const row = existing as { id: string; updated_at: string; request_count: number };
    id = row.id;
    sendDoc = Date.now() - Date.parse(row.updated_at) > RESEND_AFTER_MS;
    // 受け取ると選び直したら、止めていた配信を戻す（新しい同意）
    const { error } = await admin
      .from("lead_requests")
      .update({ ...fields, ...(v.mailOptIn ? { unsubscribed_at: null } : {}), request_count: row.request_count + 1, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      console.error("lead update failed", error.code);
      return NextResponse.json({ code: "unavailable" }, { status: 503 });
    }
  } else {
    const { data, error } = await admin.from("lead_requests").insert({ email: v.email, ...fields }).select("id").single();
    if (error || !data) {
      console.error("lead insert failed", error?.code);
      return NextResponse.json({ code: "unavailable" }, { status: 503 });
    }
    id = (data as { id: string }).id;
  }

  let mailed = false;
  if (sendDoc) {
    const appUrl = await siteOrigin();
    const unsubscribeUrl = leadUnsubscribeUrl(appUrl, id);
    try {
      mailed = await sendMail({
        to: v.email,
        replyTo: COMPANY.email,
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        ...documentMail(v, { appUrl, unsubscribeUrl }),
      });
      await sendMail({ to: process.env.LEAD_NOTIFY_TO?.trim() || COMPANY.email, ...adminNoticeMail(v, appUrl) });
    } catch (e) {
      console.error("lead mail failed", e instanceof Error ? e.name : "unknown");
    }
  }
  return NextResponse.json({ ok: true, docUrl: LEAD_DOC_PATH, mailed });
}
