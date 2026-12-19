// お問い合わせの記録を画面から読み書きする。本物では inquiries に RLS で直接、試作や表がまだ無いときはこの端末に保存する。
// 表が本番に入る前でも記録できるようにし、入ったあとは自動でそちらに保存する（端末の記録は「この端末だけ」と画面で伝える）。

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Inquiry, InquiryChannel, InquiryOutcome, InquirySource } from "./summary";

const LOCAL_KEY = (orgId: string) => `cotam-inquiries-v1:${orgId}`;
export type InquiryStore = "server" | "device";

interface Row {
  id: string;
  received_on: string;
  article_id: string | null;
  channel: InquiryChannel;
  found_via?: InquirySource | null;
  outcome: InquiryOutcome;
  amount_yen: number | null;
  note: string;
}
const fromRow = (r: Row): Inquiry => ({ id: r.id, receivedOn: r.received_on, articleId: r.article_id, channel: r.channel, foundVia: r.found_via ?? null, outcome: r.outcome, amountYen: r.amount_yen, note: r.note ?? "" });

const client = () => {
  const env = getSupabaseEnv();
  return env ? createBrowserClient(env.url, env.anonKey) : null;
};

// 「どこで知ったか」（found_via、2026-12-19）の列が本番に入る前でも、ほかは読み書きできるようにする
const COLS = "id, received_on, article_id, channel, found_via, outcome, amount_yen, note";
const OLD_COLS = "id, received_on, article_id, channel, outcome, amount_yen, note";
const missingColumn = (e: { code?: string; message?: string } | null) => !!e && (e.code === "42703" || e.code === "PGRST204" || /found_via/.test(e.message ?? ""));
const toRow = (orgId: string, i: Omit<Inquiry, "id">, userId: string | undefined, withSource: boolean) => ({
  organization_id: orgId,
  received_on: i.receivedOn,
  article_id: i.articleId,
  channel: i.channel,
  ...(withSource ? { found_via: i.foundVia } : {}),
  outcome: i.outcome,
  amount_yen: i.amountYen,
  note: i.note,
  created_by: userId,
});

/** 表がまだ無い（本番に入る前） */
const missingTable = (e: { code?: string; message?: string } | null) => !!e && (e.code === "42P01" || e.code === "PGRST205" || /inquiries/.test(e.message ?? ""));

function readLocal(orgId: string): Inquiry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY(orgId));
    return raw ? (JSON.parse(raw) as Inquiry[]) : [];
  } catch {
    return [];
  }
}
function writeLocal(orgId: string, list: Inquiry[]) {
  try {
    window.localStorage.setItem(LOCAL_KEY(orgId), JSON.stringify(list));
  } catch {
    // 保存できなくても画面は続ける
  }
}
const sortList = (list: Inquiry[]) => [...list].sort((a, b) => b.receivedOn.localeCompare(a.receivedOn));

export async function loadInquiries(orgId: string): Promise<{ list: Inquiry[]; store: InquiryStore }> {
  const db = client();
  if (!db) return { list: sortList(readLocal(orgId)), store: "device" };
  const read = (cols: string) => db.from("inquiries").select(cols).eq("organization_id", orgId).order("received_on", { ascending: false }).limit(500);
  const first = await read(COLS);
  const res = missingColumn(first.error) ? await read(OLD_COLS) : first;
  const data = res.data as unknown as Row[] | null;
  const error = res.error;
  if (error) {
    if (missingTable(error)) return { list: sortList(readLocal(orgId)), store: "device" };
    throw new Error("記録を読み込めませんでした");
  }
  // 表が入る前にこの端末に残した記録は、表へ移す
  const local = readLocal(orgId);
  if (local.length) {
    const { data: me } = await db.auth.getUser();
    let { error: e } = await db.from("inquiries").insert(local.map((i) => toRow(orgId, { ...i, foundVia: i.foundVia ?? null }, me.user?.id, true)));
    if (missingColumn(e)) ({ error: e } = await db.from("inquiries").insert(local.map((i) => toRow(orgId, i, me.user?.id, false))));
    if (!e) {
      writeLocal(orgId, []);
      return loadInquiries(orgId);
    }
  }
  return { list: ((data ?? []) as Row[]).map(fromRow), store: "server" };
}

export async function addInquiry(orgId: string, store: InquiryStore, i: Omit<Inquiry, "id">): Promise<Inquiry> {
  const db = client();
  if (store === "server" && db) {
    const { data: me } = await db.auth.getUser();
    const first = await db.from("inquiries").insert(toRow(orgId, i, me.user?.id, true)).select(COLS).single();
    const res = missingColumn(first.error) ? await db.from("inquiries").insert(toRow(orgId, i, me.user?.id, false)).select(OLD_COLS).single() : first;
    const data = res.data as unknown as Row | null;
    const error = res.error;
    if (error || !data) throw new Error("記録できませんでした。もう一度お試しください");
    return fromRow(data as Row);
  }
  const saved = { ...i, id: `local-${Date.now()}` };
  writeLocal(orgId, sortList([saved, ...readLocal(orgId)]));
  return saved;
}

export async function updateInquiry(orgId: string, store: InquiryStore, id: string, patch: Partial<Pick<Inquiry, "outcome" | "amountYen" | "note" | "foundVia">>): Promise<void> {
  const db = client();
  if (store === "server" && db) {
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.outcome) row.outcome = patch.outcome;
    if (patch.amountYen !== undefined) row.amount_yen = patch.amountYen;
    if (patch.note !== undefined) row.note = patch.note;
    if (patch.foundVia !== undefined) row.found_via = patch.foundVia;
    const { error } = await db.from("inquiries").update(row).eq("id", id);
    if (error) throw new Error("直せませんでした。もう一度お試しください");
    return;
  }
  writeLocal(orgId, readLocal(orgId).map((x) => (x.id === id ? { ...x, ...patch } : x)));
}

export async function deleteInquiry(orgId: string, store: InquiryStore, id: string): Promise<void> {
  const db = client();
  if (store === "server" && db) {
    const { error } = await db.from("inquiries").delete().eq("id", id);
    if (error) throw new Error("消せませんでした。もう一度お試しください");
    return;
  }
  writeLocal(orgId, readLocal(orgId).filter((x) => x.id !== id));
}
