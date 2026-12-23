"use client";

// 資料請求のフォーム（/shiryo）。会社名・お名前・メールだけ必須。送れたら、その場で資料を開けるようにする。
// 失敗したら入力を残して、もう一度送れるようにする。どのボタンから来たか（?from=）だけ一緒に送る。
import Link from "next/link";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { LEAD_EMPLOYEES, LEAD_LIMITS, normalizeLead, type LeadField } from "@/lib/leads/form";
import { LEAD_DOC_PAGES, LEAD_DOC_PATH } from "@/lib/leads/mail";

type State = "idle" | "sending" | "done" | "error";

const MESSAGES: Record<LeadField, string> = {
  company: "会社名を入れてください。",
  name: "お名前を入れてください。",
  email: "メールアドレスの形を確かめてください。",
};

const input = "min-h-12 w-full min-w-0 rounded-md border border-sumi/40 bg-white px-3 text-base text-sumi placeholder:text-sumi/40 focus:border-indigo focus:outline-none focus:ring-4 focus:ring-indigo/15";

export function ShiryoForm() {
  const [v, setV] = useState({ company: "", name: "", email: "", industry: "", employees: "", interest: "" });
  // 受け取りは本人が選ぶ（初めは外しておく。2026-12-23 3社採点で「資料だけ欲しい人が迷う」）
  const [mailOptIn, setMailOptIn] = useState(false);
  const [website, setWebsite] = useState("");
  const [startedAt] = useState(() => Date.now());
  const [state, setState] = useState<State>("idle");
  const [bad, setBad] = useState<LeadField | null>(null);
  const [mailed, setMailed] = useState(true);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    if (bad === k) setBad(null);
    if (state === "error") setState("idle");
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const source = new URLSearchParams(window.location.search).get("from") ?? "shiryo";
    const body = { ...v, employees: v.employees || null, mailOptIn, source };
    const check = normalizeLead(body);
    if (!check.ok) {
      setBad(check.field);
      document.getElementById(`lead-${check.field}`)?.focus();
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, website, startedAt }) });
      const json = (await res.json().catch(() => ({}))) as { field?: LeadField; mailed?: boolean };
      if (res.status === 400 && json.field) {
        setBad(json.field);
        setState("idle");
        return;
      }
      if (!res.ok) return setState("error");
      setMailed(json.mailed !== false);
      setState("done");
      // スマホでは入力欄が下の方にあるので、受け付けた案内を画面に出す
      requestAnimationFrame(() => document.getElementById("form")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      // どこから来た請求かだけ数える（名前やメールアドレスは送らない）
      trackEvent("generate_lead", { form: "shiryo", from: check.value.source });
    } catch {
      setState("error");
    }
  };

  if (state === "done")
    return (
      <div className="rounded-md border-2 border-indigo bg-white p-6 sm:p-8" role="status">
        <p className="text-sm font-bold tracking-wider text-indigo">受け付けました</p>
        <p className="mt-2 text-2xl font-black leading-snug">資料をご用意しました。</p>
        <p className="mt-1 text-sm text-muted">A4横・{LEAD_DOC_PAGES}ページ。3分ほどで読めます。</p>
        <a href={LEAD_DOC_PATH} target="_blank" rel="noopener" className="btn-primary mt-5 flex min-h-14 w-full items-center justify-center px-5 text-lg">
          資料を開く（PDF）
        </a>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {mailed ? <>同じものを {v.email} へお送りしました。届かないときは、迷惑メールのフォルダもご覧ください。</> : <>メールでのお届けに少し時間がかかっています。上のボタンから、いつでも開けます。</>}
        </p>
        <div className="mt-6 border-t border-sumi/15 pt-5">
          <b className="block">読んだら、ためしてみませんか</b>
          <p className="mt-1 text-sm leading-relaxed">しおりの質問に1つ答えるだけで、記事の書き出しができます。登録は要りません。</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Link href="/try" className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-indigo px-4 font-bold text-indigo hover:bg-indigo/5">
              30秒でためす
            </Link>
            <Link href="/column" className="inline-flex min-h-12 items-center justify-center rounded-md px-4 font-bold text-indigo underline underline-offset-4">
              読みものを見る
            </Link>
          </div>
        </div>
      </div>
    );

  const err = (f: LeadField) => (bad === f ? <p id={`lead-${f}-err`} className="mt-1 text-sm font-bold text-[#b3261e]" role="alert">{MESSAGES[f]}</p> : null);
  const req = <span className="ml-1 rounded bg-indigo px-1.5 py-0.5 text-[11px] font-bold text-white">必須</span>;
  const opt = <span className="ml-1 text-xs font-bold text-muted">任意</span>;

  return (
    <form onSubmit={send} noValidate className="relative space-y-4 rounded-md border border-sumi/20 bg-white p-5 shadow-[0_2px_0_rgba(31,42,51,0.06)] sm:p-7">
      <div>
        <p className="text-lg font-black">資料を受け取る（無料）</p>
        <p className="mt-1 text-sm text-muted">入力は1分ほど。送るとすぐに読めます。</p>
      </div>
      {/* ロボットよけ。人には見えない */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute -left-[9999px] h-px w-px opacity-0" />
      <div>
        <label htmlFor="lead-company" className="text-sm font-bold">会社名{req}</label>
        <input id="lead-company" className={`${input} mt-1`} value={v.company} onChange={set("company")} autoComplete="organization" maxLength={LEAD_LIMITS.company} placeholder="例）山田精工株式会社" aria-invalid={bad === "company"} aria-describedby={bad === "company" ? "lead-company-err" : undefined} />
        {err("company")}
      </div>
      <div>
        <label htmlFor="lead-name" className="text-sm font-bold">お名前{req}</label>
        <input id="lead-name" className={`${input} mt-1`} value={v.name} onChange={set("name")} autoComplete="name" maxLength={LEAD_LIMITS.name} placeholder="例）山田 太郎" aria-invalid={bad === "name"} aria-describedby={bad === "name" ? "lead-name-err" : undefined} />
        {err("name")}
      </div>
      <div>
        <label htmlFor="lead-email" className="text-sm font-bold">メールアドレス{req}</label>
        <input id="lead-email" type="email" inputMode="email" className={`${input} mt-1`} value={v.email} onChange={set("email")} autoComplete="email" placeholder="例）yamada@example.co.jp" aria-invalid={bad === "email"} aria-describedby={bad === "email" ? "lead-email-err" : undefined} />
        {err("email")}
      </div>
      <details className="group rounded-md border border-dashed border-sumi/30 px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-indigo">業種・人数・気になること（任意）</summary>
        <div className="mt-3 space-y-4">
          <div>
            <label htmlFor="lead-industry" className="text-sm font-bold">業種{opt}</label>
            <input id="lead-industry" className={`${input} mt-1`} value={v.industry} onChange={set("industry")} maxLength={LEAD_LIMITS.industry} placeholder="例）金属の切削加工" />
          </div>
          <fieldset>
            <legend className="text-sm font-bold">会社の人数{opt}</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {LEAD_EMPLOYEES.map((e) => (
                <label key={e.value} className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-bold ${v.employees === e.value ? "border-indigo bg-indigo text-white" : "border-sumi/30 bg-white"}`}>
                  <input type="radio" name="employees" value={e.value} checked={v.employees === e.value} onChange={set("employees")} className="sr-only" />
                  {e.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="lead-interest" className="text-sm font-bold">気になっていること{opt}</label>
            <textarea id="lead-interest" className={`${input} mt-1 min-h-24 py-2`} value={v.interest} onChange={set("interest")} maxLength={LEAD_LIMITS.interest} placeholder="例）ホームページからの問い合わせを増やしたい" />
          </div>
        </div>
      </details>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" checked={mailOptIn} onChange={(e) => setMailOptIn(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#1e4f7c]" />
        <span>メールで受け取る：はじめの10日ほどで使い方のヒント3通、そのあと新しい読みもののお知らせ（月2回）。メールの下のリンクから、いつでも止められます。</span>
      </label>
      <button type="submit" disabled={state === "sending"} className="btn-primary min-h-14 w-full px-5 text-lg">
        {state === "sending" ? "送っています…" : "資料を受け取る"}
      </button>
      <p className="text-xs leading-relaxed text-muted" role={state === "error" ? "alert" : undefined}>
        {state === "error" ? (
          <b className="text-[#b3261e]">送信できませんでした。時間をおいて、もう一度お試しください。</b>
        ) : (
          <>
            送信しても、契約やお支払いは始まりません。いただいた情報は
            <Link href="/privacy" className="underline underline-offset-2">プライバシーポリシー</Link>
            のとおりに扱います。
          </>
        )}
      </p>
    </form>
  );
}
