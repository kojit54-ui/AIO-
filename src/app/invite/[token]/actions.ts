"use server";

import { cookies } from "next/headers";
import { siteOrigin } from "@/lib/auth/origin";
import { type AcceptResult, acceptInvitation } from "@/lib/auth/invitations";
import { INVITE_EMAIL_COOKIE } from "./cookie";

export async function acceptInvite(token: string): Promise<AcceptResult> {
  const origin = await siteOrigin();
  const result = await acceptInvitation(token, origin);
  // 受け付けたあと、この画面は「使用済み」として読み直される。番号を入れる欄を出し続けるため、
  // 招待された本人のブラウザにだけメールアドレスを1時間残す（2026-12-14 お客様役の通し「すでに使われています」と出た）
  if (result.ok && result.email) {
    (await cookies()).set(INVITE_EMAIL_COOKIE, result.email, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 3600, path: "/invite" });
  }
  return result.ok ? { ok: true } : result;
}
