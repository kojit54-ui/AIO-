// 初めての請求の前の日のお知らせ（規約 第3条「初めての請求の前の日に、メールでお知らせします」）。
// 毎朝9時（日本時間）の定期作業から呼ぶ。解約の締め切りが24時間以内に来て、まだ送っていない会社へ1回だけ送る。

import type { SupabaseClient } from "@supabase/supabase-js";
import { SERVICE_NAME } from "@/lib/brand";
import { CONTACT_EMAIL } from "@/lib/legal";
import { type Mail, sendMail } from "@/lib/newsletter/send";
import { cancelDeadline, chargeAt, jstDate, jstDateTime, yen } from "./plan";

export function renderTrialReminder(input: { orgName: string; trialEndMs: number; appUrl: string; launchOfferUntil?: string | null; earlyPriceYen?: number | null }): Omit<Mail, "to"> {
  const amount = chargeAt(new Date(input.trialEndMs).toISOString(), input.launchOfferUntil, input.earlyPriceYen);
  const charge = jstDate(input.trialEndMs);
  const cancelBy = jstDateTime(cancelDeadline(input.trialEndMs));
  const lines = [
    `${input.orgName} さま`,
    "",
    `いつも${SERVICE_NAME}をお使いいただき、ありがとうございます。案内役のしおりです。`,
    `7日間のお試しは、明日で終わります。${charge}に、初めての月額 ${yen(amount)}（税込${input.earlyPriceYen ? "。先着価格" : ""}）を、ご登録のカードに請求します。`,
    "",
    "このまま続ける場合は、何もしなくて大丈夫です。",
    `やめる場合は、${cancelBy}（日本時間）までに、マイページの「お支払い」から解約してください。料金はかかりません。`,
    `${input.appUrl}/mypage`,
    "",
    "有料になったあとも、マイページからいつでも解約できます（とちゅうで解約したときの日割りの返金はありません）。",
    `わからないことは ${CONTACT_EMAIL} までお知らせください。`,
  ];
  const text = lines.join("\n");
  const html = `<div style="font-family:sans-serif;line-height:1.8;color:#1f2937">${lines
    .map((l) => (l.startsWith("http") ? `<p><a href="${l}">マイページを開く</a></p>` : l ? `<p style="margin:0 0 4px">${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>` : "<br>"))
    .join("")}</div>`;
  return { subject: `【${SERVICE_NAME}】お試しは明日まで。${charge}に初回の請求をします`, text, html };
}

/** 前の日のお知らせを送る時か。解約の締め切りがこれから24時間以内に来るとき */
export function isReminderDue(trialEndMs: number, nowMs: number): boolean {
  const deadline = cancelDeadline(trialEndMs);
  return deadline > nowMs && deadline <= nowMs + 24 * 3600_000;
}

export interface ReminderResult {
  due: number;
  sent: number;
  failed: number;
}

export async function runTrialReminders(deps: { admin: SupabaseClient; appUrl: string; dryRun?: boolean; now?: Date; env?: Record<string, string | undefined> }): Promise<ReminderResult> {
  const now = deps.now ?? new Date();
  // 解約の締め切り（初回の請求の前の日の23時59分）が24時間以内に来る会社へ送る。請求の時刻は締め切りの最大24時間あとなので、48時間先まで読んで絞る
  const until = new Date(now.getTime() + 48 * 3600_000);
  const { data: rows } = await deps.admin
    .from("org_billing")
    .select("*, organizations(name)")
    .eq("status", "trialing")
    .eq("cancel_at_period_end", false)
    .is("trial_reminder_sent_at", null)
    .gt("trial_end", now.toISOString())
    .lte("trial_end", until.toISOString());
  const due = (rows ?? []).filter((r) => isReminderDue(new Date(r.trial_end as string).getTime(), now.getTime()));
  const result: ReminderResult = { due: due.length, sent: 0, failed: 0 };
  if (deps.dryRun) return result;
  for (const r of due) {
    const orgName = (r.organizations as unknown as { name: string } | null)?.name ?? "お客様";
    const mail = renderTrialReminder({ orgName, trialEndMs: new Date(r.trial_end as string).getTime(), appUrl: deps.appUrl, launchOfferUntil: (r as { launch_offer_until?: string | null }).launch_offer_until ?? null, earlyPriceYen: (r as { early_price_yen?: number | null }).early_price_yen ?? null });
    const { data: members } = await deps.admin.from("memberships").select("user_id").eq("organization_id", r.organization_id).eq("role", "client_member").is("revoked_at", null);
    let ok = false;
    for (const m of members ?? []) {
      const { data: u } = await deps.admin.auth.admin.getUserById(m.user_id as string);
      if (!u.user?.email) continue;
      try {
        if (await sendMail({ to: u.user.email, ...mail }, deps.env)) ok = true;
      } catch {
        // 1人に送れなくても、ほかの人には送る
      }
    }
    if (ok) {
      await deps.admin.from("org_billing").update({ trial_reminder_sent_at: now.toISOString() }).eq("organization_id", r.organization_id);
      result.sent++;
    } else result.failed++;
  }
  return result;
}
