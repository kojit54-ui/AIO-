import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState, Notice } from "@/components/ui";
import { LEAD_EMPLOYEES } from "@/lib/leads/form";
import { LEAD_DIGEST_DAYS, LEAD_STEP_DAYS } from "@/lib/leads/mail";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { CopyEmails } from "../waitlist/CopyEmails";

// 資料請求の一覧（/shiryo から）。全社管理者だけ。メールの進み具合（ヒント何通目・止めたか）も見る。
// 名前やメールは画面の外（ログなど）に出さない。

export const dynamic = "force-dynamic";

interface Row {
  id: string;
  email: string;
  company: string;
  name: string;
  industry: string;
  employees: string | null;
  interest: string;
  source: string;
  mail_opt_in: boolean;
  unsubscribed_at: string | null;
  step: number;
  last_mailed_at: string | null;
  request_count: number;
  created_at: string;
}

const fmt = (s: string) => new Date(s).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** この n 日に届いた数 */
function countSince(rows: Row[], days: number): number {
  const since = Date.now() - days * 86_400_000;
  return rows.filter((r) => Date.parse(r.created_at) >= since).length;
}

function mailState(r: Row): { label: string; tone: "ok" | "muted" | "warn" } {
  if (!r.mail_opt_in) return { label: "資料のメールだけ", tone: "muted" };
  if (r.unsubscribed_at) return { label: `配信停止（${fmt(r.unsubscribed_at)}）`, tone: "warn" };
  if (r.step < LEAD_STEP_DAYS.length) return { label: `ヒント ${r.step} / ${LEAD_STEP_DAYS.length}通`, tone: "ok" };
  return { label: "えらばれ便り（月2回）", tone: "ok" };
}

export default async function AdminLeadsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <main className="page max-w-4xl">
        <EmptyState title="この画面は検証環境・本番環境で使います">画面試作（架空データ）では使えません。</EmptyState>
      </main>
    );
  }
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/admin/leads");
  const { data: isAdmin } = await supabase.from("app_admins").select("user_id").eq("user_id", auth.user.id).maybeSingle();
  if (!isAdmin) {
    return (
      <main className="page max-w-4xl">
        <EmptyState mood="sad" title="この画面を表示する権限がありません">全社管理者だけが使えます。</EmptyState>
      </main>
    );
  }

  const { data, error } = await createAdminSupabase()
    .from("lead_requests")
    .select("id, email, company, name, industry, employees, interest, source, mail_opt_in, unsubscribed_at, step, last_mailed_at, request_count, created_at")
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) {
    return (
      <main className="page max-w-4xl space-y-4">
        <h1 className="text-2xl font-black">資料請求</h1>
        <Notice tone="warn" title="まだ使えません">
          SQL（supabase/migrations/20261223090000_lead_requests.sql）を流すと、この画面が使えるようになります。
        </Notice>
      </main>
    );
  }
  const rows = (data ?? []) as Row[];
  const last30 = countSince(rows, 30);
  const subscribed = rows.filter((r) => r.mail_opt_in && !r.unsubscribed_at);
  const bySource = Object.entries(rows.reduce<Record<string, number>>((a, r) => ({ ...a, [r.source]: (a[r.source] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const employees = (v: string | null) => LEAD_EMPLOYEES.find((e) => e.value === v)?.label ?? "";

  return (
    <main className="page max-w-4xl space-y-4">
      <h1 className="text-2xl font-black sm:text-3xl">資料請求</h1>
      <p className="text-muted">
        <Link href="/shiryo" className="underline">資料請求のページ</Link>から届いた人です。資料はその場で開け、同じものをメールでも送っています。
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card text-center">
          <div className="text-3xl font-black text-brand">{rows.length}</div>
          <div className="text-sm text-muted">これまで</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-black text-brand">{last30}</div>
          <div className="text-sm text-muted">この30日</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-black text-brand">{subscribed.length}</div>
          <div className="text-sm text-muted">メールを受け取っている人</div>
        </div>
      </div>
      <div className="card space-y-2 text-sm">
        <h2 className="font-black">自動で送っているメール</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>すぐ：資料のお届け（全員）</li>
          <li>{LEAD_STEP_DAYS.join("日後・")}日後：使い方のヒント（AIに紹介される会社が書いていること → 30秒でためす → 料金と始め方）</li>
          <li>そのあと：毎月{LEAD_DIGEST_DAYS.join("日と")}日の朝10時に「えらばれ便り」（新しく出た読みもの。無い回は送らない）</li>
        </ul>
        <p className="text-muted">受け取りに同意した人だけに送ります。メールの下のリンクで、本人がいつでも止められます。</p>
        {bySource.length > 0 && <p className="text-muted">どこから：{bySource.map(([s, n]) => `${s} ${n}人`).join("・")}</p>}
        <CopyEmails emails={subscribed.map((r) => r.email)} />
      </div>
      {rows.length === 0 ? (
        <EmptyState title="まだいません">届いたら、ここに新しい順に並びます。</EmptyState>
      ) : (
        <ul className="card divide-y divide-line p-0">
          {rows.map((r) => {
            const m = mailState(r);
            return (
              <li key={r.id} className="space-y-1 px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-bold">
                    {r.company}　{r.name} さま
                  </span>
                  <span className="text-sm text-muted">
                    {fmt(r.created_at)}
                    {r.request_count > 1 ? `（${r.request_count}回目）` : ""}
                  </span>
                </div>
                <div className="break-all text-sm">{r.email}</div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {r.industry && <span className="rounded-full bg-brand-soft px-2 py-0.5">{r.industry}</span>}
                  {r.employees && <span className="rounded-full bg-brand-soft px-2 py-0.5">{employees(r.employees)}</span>}
                  <span className="rounded-full bg-brand-soft px-2 py-0.5">{r.source}</span>
                  <span className={`rounded-full px-2 py-0.5 font-bold ${m.tone === "ok" ? "bg-ok-soft text-ok" : m.tone === "warn" ? "bg-warn-soft text-warn" : "bg-brand-soft text-muted"}`}>{m.label}</span>
                </div>
                {r.interest && <p className="text-sm text-muted">「{r.interest}」</p>}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
