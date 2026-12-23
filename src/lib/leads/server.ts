// 資料請求をくれた人へ、送る日が来たメールを送る（サーバー側だけ。/api/cron/lead-mail から毎朝呼ぶ）。
// 受け取りに同意していない人・止めた人には送らない。送る設定（SMTP）が無ければ、数えるだけで送らない。
// 何度呼ばれても、同じ人に同じ日に2通は送らない（last_mailed_at で止める）。

import type { SupabaseClient } from "@supabase/supabase-js";
import { COMPANY } from "@/lib/about";
import { sendMail, smtpConfig } from "@/lib/newsletter/send";
import { digestColumns, digestMail, nextLeadMail, stepMail, type LeadMail } from "./mail";
import { leadUnsubscribeUrl } from "./sign";

const BATCH = 300;

interface Row {
  id: string;
  email: string;
  company: string;
  name: string;
  mail_opt_in: boolean;
  unsubscribed_at: string | null;
  step: number;
  last_mailed_at: string | null;
  last_digest_on: string | null;
  created_at: string;
}

export interface LeadMailResult {
  configured: boolean;
  checked: number;
  steps: number;
  digests: number;
  skipped: number;
  failed: number;
}

export async function runLeadMail(deps: { admin: SupabaseClient; appUrl: string; dryRun?: boolean; now?: Date; env?: Record<string, string | undefined> }): Promise<LeadMailResult> {
  const env = deps.env ?? process.env;
  const now = deps.now ?? new Date();
  const configured = !!smtpConfig(env);
  const result: LeadMailResult = { configured, checked: 0, steps: 0, digests: 0, skipped: 0, failed: 0 };
  const { data, error } = await deps.admin
    .from("lead_requests")
    .select("id, email, company, name, mail_opt_in, unsubscribed_at, step, last_mailed_at, last_digest_on, created_at")
    .eq("mail_opt_in", true)
    .is("unsubscribed_at", null)
    .order("created_at", { ascending: true })
    .limit(5000);
  if (error) throw new Error(`lead_requests: ${error.code}`);
  const signupOpen = env.NEXT_PUBLIC_SIGNUP_OPEN?.trim() === "on";
  let sent = 0;
  const count = (kind: "step" | "digest") => {
    if (kind === "step") result.steps++;
    else result.digests++;
  };
  for (const r of (data ?? []) as Row[]) {
    if (sent >= BATCH) break;
    result.checked++;
    const next = nextLeadMail({ createdAt: r.created_at, mailOptIn: r.mail_opt_in, unsubscribedAt: r.unsubscribed_at, step: r.step, lastMailedAt: r.last_mailed_at, lastDigestOn: r.last_digest_on }, now);
    if (!next) continue;
    const unsubscribeUrl = leadUnsubscribeUrl(deps.appUrl, r.id, env);
    const links = { appUrl: deps.appUrl, unsubscribeUrl, signupOpen };
    let mail: LeadMail | null;
    let patch: Record<string, unknown>;
    if (next.kind === "step") {
      mail = stepMail(next.index, r, links);
      patch = { step: next.index + 1 };
    } else {
      mail = digestMail(digestColumns(r.last_digest_on, now), next.today, r, links);
      patch = { last_digest_on: next.today };
    }
    if (deps.dryRun || !configured) {
      if (mail) count(next.kind);
      continue;
    }
    try {
      if (mail) {
        await sendMail({ to: r.email, replyTo: COMPANY.email, headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, ...mail }, env);
        patch.last_mailed_at = now.toISOString();
        sent++;
        count(next.kind);
      } else {
        // 載せる読みものが無い日は送らずに、その日の分を済ませる
        result.skipped++;
      }
      await deps.admin.from("lead_requests").update(patch).eq("id", r.id);
    } catch (e) {
      result.failed++;
      console.error("lead mail failed", e instanceof Error ? e.name : "unknown");
    }
  }
  return result;
}
