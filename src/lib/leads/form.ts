// 資料請求（/shiryo）の入力。画面とサーバーで同じ検査を使う（docs/DECISIONS.md 2026-12-23）。
// 聞くのは、資料を送るのに要ること（会社名・お名前・メール）と、メールを受け取るかどうかだけ。業種・人数・気になることは任意。

import { normalizeEmail } from "@/lib/waitlist";

export const LEAD_EMPLOYEES = [
  { value: "1", label: "ひとり" },
  { value: "2-9", label: "2〜9人" },
  { value: "10-29", label: "10〜29人" },
  { value: "30+", label: "30人以上" },
] as const;
export type LeadEmployees = (typeof LEAD_EMPLOYEES)[number]["value"];

export const LEAD_LIMITS = { company: 100, name: 50, industry: 50, interest: 300, source: 40 } as const;

export interface LeadInput {
  email: string;
  company: string;
  name: string;
  industry: string;
  employees: LeadEmployees | null;
  interest: string;
  /** メールで読みものの新着などを受け取る（特定電子メール法の同意） */
  mailOptIn: boolean;
  /** どのボタンから来たか（/shiryo?from=…）。英数字と - _ だけ */
  source: string;
}

export type LeadField = "email" | "company" | "name";

const text = (raw: unknown, max: number) => (typeof raw === "string" ? raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

export function normalizeSourceTag(raw: unknown): string {
  const v = typeof raw === "string" ? raw.trim().toLowerCase().slice(0, LEAD_LIMITS.source) : "";
  return /^[a-z0-9_-]+$/.test(v) ? v : "shiryo";
}

/** 入力を確かめて、そろえた形で返す。足りない欄があれば、その欄の名前を返す */
export function normalizeLead(body: Record<string, unknown> | null): { ok: true; value: LeadInput } | { ok: false; field: LeadField } {
  // 画面の上から順に確かめる（最初に足りない欄へ案内する）
  const company = text(body?.company, LEAD_LIMITS.company);
  if (!company) return { ok: false, field: "company" };
  const name = text(body?.name, LEAD_LIMITS.name);
  if (!name) return { ok: false, field: "name" };
  const email = normalizeEmail(body?.email);
  if (!email) return { ok: false, field: "email" };
  const employees = LEAD_EMPLOYEES.find((e) => e.value === body?.employees)?.value ?? null;
  return {
    ok: true,
    value: {
      email,
      company,
      name,
      industry: text(body?.industry, LEAD_LIMITS.industry),
      employees,
      interest: text(body?.interest, LEAD_LIMITS.interest),
      mailOptIn: body?.mailOptIn === true,
      source: normalizeSourceTag(body?.source),
    },
  };
}
