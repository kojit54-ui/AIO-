// 毎朝10時（日本時間）に、資料請求をくれた人へ、送る日が来たメール（ヒント・えらばれ便り）を送る。
// Supabase の pg_cron（SCHEDULER_SECRET）か Vercel の Cron（CRON_SECRET）が鍵を付けてくる（src/lib/cron/auth.ts）。?dry=1 なら数えるだけ。

import { type NextRequest, NextResponse } from "next/server";
import { siteOrigin } from "@/lib/auth/origin";
import { cronCaller } from "@/lib/cron/auth";
import { runLeadMail } from "@/lib/leads/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const caller = cronCaller(request.headers.get("authorization"));
  console.log("[lead-mail]", JSON.stringify({ caller: caller ?? "forbidden" }));
  if (!caller) return NextResponse.json({ code: "forbidden" }, { status: 401 });
  if (!isSupabaseConfigured()) return NextResponse.json({ code: "not_found" }, { status: 404 });
  const result = await runLeadMail({ admin: createAdminSupabase(), appUrl: await siteOrigin(), dryRun: request.nextUrl.searchParams.get("dry") === "1" });
  return NextResponse.json(result);
}
