// 資料請求のメールの「配信を止める」リンク。署名を確かめて止める。ログインは要らない。
// メールソフトの「配信停止」ボタン（List-Unsubscribe-Post、ワンクリック）にも対応するため POST も受ける。

import { type NextRequest, NextResponse } from "next/server";
import { verifyLeadUnsubscribe } from "@/lib/leads/sign";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const page = (title: string, body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:sans-serif;background:#f7f4ec;color:#1f2a33;padding:40px 16px;text-align:center"><h1 style="font-size:20px">${title}</h1><p style="line-height:1.8">${body}</p><p><a href="/column" style="color:#1e4f7c">読みものを見る</a></p></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );

async function stop(request: NextRequest): Promise<"ok" | "bad" | "error"> {
  const u = request.nextUrl.searchParams.get("u") ?? "";
  const s = request.nextUrl.searchParams.get("s") ?? "";
  if (!UUID.test(u) || !verifyLeadUnsubscribe(u, s) || !isSupabaseConfigured()) return "bad";
  const { error } = await createAdminSupabase().from("lead_requests").update({ unsubscribed_at: new Date().toISOString() }).eq("id", u).is("unsubscribed_at", null);
  return error ? "error" : "ok";
}

export async function GET(request: NextRequest) {
  const r = await stop(request);
  if (r === "bad") return page("リンクが正しくありません", `お手数ですが、メールに書いてあるお問い合わせ先へご連絡ください。`, 400);
  if (r === "error") return page("配信を止められませんでした", "少し待ってから、もう一度リンクを開いてください。", 500);
  return page("メールの配信を止めました", "これからは、AIOえらばれ帳からのお知らせメールは届きません。ご覧いただき、ありがとうございました。");
}

export async function POST(request: NextRequest) {
  const r = await stop(request);
  return NextResponse.json({ ok: r === "ok" }, { status: r === "ok" ? 200 : r === "bad" ? 400 : 500 });
}
