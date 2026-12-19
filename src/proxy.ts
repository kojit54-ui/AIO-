// ログインのセッション（Cookie）を毎回のリクエストで更新する。Supabase 未設定のあいだは何もしない。

import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  // ログインしていない人のトップ（/）は、サーバーで入口のページへ送る（2026-12-19）。
  // これまでは画面の中で送っていたので、検索やAIのロボットには「検索に出さないで」の付いたトップが見えていた
  if (!data.user && request.nextUrl.pathname === "/" && !request.nextUrl.search) {
    const to = request.nextUrl.clone();
    to.pathname = "/welcome";
    return NextResponse.redirect(to, 307);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
