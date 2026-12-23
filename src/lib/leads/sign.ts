// 資料請求のメールの「配信を止める」リンクの署名（サーバー側だけ）。リンクを受け取った本人だけが止められるように。
import { createHmac, timingSafeEqual } from "node:crypto";

function secret(env: Record<string, string | undefined>) {
  return env.NEWSLETTER_SECRET || env.CRON_SECRET || "";
}

export function leadUnsubscribeSig(leadId: string, env: Record<string, string | undefined> = process.env): string {
  return createHmac("sha256", secret(env)).update(`lead-unsubscribe:${leadId}`).digest("base64url");
}

export function verifyLeadUnsubscribe(leadId: string, sig: string, env: Record<string, string | undefined> = process.env): boolean {
  if (!secret(env)) return false;
  const a = Buffer.from(leadUnsubscribeSig(leadId, env));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function leadUnsubscribeUrl(appUrl: string, leadId: string, env: Record<string, string | undefined> = process.env): string {
  return `${appUrl}/api/leads/unsubscribe?u=${encodeURIComponent(leadId)}&s=${leadUnsubscribeSig(leadId, env)}`;
}
