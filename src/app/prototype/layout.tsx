"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { useStore } from "@/mock/store";
import { PrototypeNotice } from "@/prototype/components";
import { createGrowRemote } from "@/prototype/remote";
import { connectGrow, growActions, reloadGrow, useGrowSync } from "@/prototype/store";
import { SERVICE_NAME } from "@/lib/brand";

const NAV = [
  { href: "/prototype", label: "ホーム" },
  { href: "/prototype/hearing", label: "会社のことを教える" },
  { href: "/prototype/strengths", label: "強みの帳面" },
  { href: "/prototype/plan", label: "書く記事を決める" },
  { href: "/prototype/keywords", label: "書く記事リスト" },
];
/** 担当者だけに出す（お客様の画面に「コタムの画面」が出ていた。2026-12-13 お客様役の通し） */
const COACH_NAV = { href: "/prototype/coach", label: "担当者の画面" };

const ORG_KEY = "cotam-grow-org-v1";

export default function PrototypeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const store = useStore();
  const remoteMode = store.mode === "remote";
  const orgs = useMemo(() => store.db.organizations.filter((o) => store.user?.organizationIds.includes(o.id)), [store.db.organizations, store.user]);
  // 会社の一覧はブラウザで読み込んでから出るので、サーバーの描画と食い違わない
  const [picked, setPicked] = useState<string | null>(() => {
    try {
      return typeof window === "undefined" ? null : window.localStorage.getItem(ORG_KEY);
    } catch {
      return null;
    }
  });
  const orgId = remoteMode ? (orgs.find((o) => o.id === picked)?.id ?? orgs[0]?.id ?? null) : null;
  const orgName = remoteMode ? (orgs.find((o) => o.id === orgId)?.name ?? "") : "さくら住まい工房（架空）";
  const sync = useGrowSync();
  const nav = store.user?.role === "coach" ? [...NAV, COACH_NAV] : NAV;
  // 「保存しました」は保存した直後だけ出す（何もしていないのにずっと出ていて、本当に保存できたか分からなかった）
  const [savedFlash, setSavedFlash] = useState(false);
  const [wasSaving, setWasSaving] = useState(false);
  if (sync.saving !== wasSaving) {
    setWasSaving(sync.saving);
    if (!sync.saving && !sync.error) setSavedFlash(true);
  }
  useEffect(() => {
    if (!savedFlash) return;
    const t = setTimeout(() => setSavedFlash(false), 2500);
    return () => clearTimeout(t);
  }, [savedFlash]);

  useEffect(() => {
    const env = getSupabaseEnv();
    if (!remoteMode || !env) {
      connectGrow(null);
      return;
    }
    if (!orgId) return;
    // @supabase/ssr のブラウザ用は1つだけ作られ、ログインの状態を本体の画面と共有する
    connectGrow(createGrowRemote(createBrowserClient(env.url, env.anonKey), orgId));
  }, [remoteMode, orgId]);

  if (remoteMode && store.ready && !store.user) {
    return (
      <main className="page space-y-3">
        <h1 className="text-2xl font-bold">ログインしてください</h1>
        <p className="text-muted">会社のことや書く記事リストは、会社ごとに保存されます。ログインすると続きから始められます。</p>
        <Link href="/login" className="btn-primary inline-block">
          ログインする
        </Link>
      </main>
    );
  }
  if (remoteMode && store.ready && store.user && !orgId) {
    return (
      <main className="page space-y-3">
        <h1 className="text-2xl font-bold">会社の登録がまだです</h1>
        <p className="text-muted">このアカウントには、まだ会社がひもづいていません。お問い合わせ窓口にお知らせください。</p>
      </main>
    );
  }

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link href="/prototype" className="group flex min-w-0 items-center gap-3 font-bold">
            <span className="grid h-10 w-10 shrink-0 -rotate-6 place-items-center rounded-xl bg-brand text-lg text-white transition-transform group-hover:rotate-6" aria-hidden>
              ✎
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-muted">{SERVICE_NAME}{remoteMode ? "" : "（新しい流れの試作）"}</span>
              <span className="block truncate text-lg font-black">{orgName}</span>
            </span>
          </Link>
          {remoteMode ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted" role="status" aria-live="polite">
                {sync.saving ? "保存しています…" : sync.error ? "読み込めませんでした" : !sync.loaded ? "読み込んでいます…" : savedFlash ? "✓ 保存しました" : ""}
              </span>
              {orgs.length > 1 && (
                <label className="flex items-center gap-1 text-sm">
                  <span className="text-muted">会社</span>
                  <select
                    className="field min-h-9 w-auto py-1"
                    value={orgId ?? ""}
                    onChange={(e) => {
                      setPicked(e.target.value);
                      try {
                        window.localStorage.setItem(ORG_KEY, e.target.value);
                      } catch {
                        // 覚えられなくても切りかえはできる
                      }
                    }}
                  >
                    {orgs.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="btn-secondary min-h-9 px-3 py-1 text-sm"
              onClick={() => {
                if (window.confirm("試作で入力した内容を消して、最初からやり直します。よろしいですか？")) growActions.reset();
              }}
            >
              最初からやり直す
            </button>
          )}
        </div>
        {/* スマホでは2段に折り返し、右側が隠れないようにする（2026-12-13「書く記事を決める」から右が見えなかった） */}
        <nav className="mx-auto max-w-6xl px-4 sm:px-6" aria-label="画面の切りかえ">
          <ul className="flex flex-wrap gap-x-1">
            {nav.map((n) => {
              const active = n.href === "/prototype" ? pathname === n.href : pathname.startsWith(n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-block whitespace-nowrap border-b-2 px-2 py-2 text-sm sm:px-3 ${active ? "border-brand font-semibold text-brand-dark" : "border-transparent text-muted"}`}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <div className="mx-auto max-w-6xl space-y-2 px-4 pt-4 sm:px-6">
        <PrototypeNotice saved={remoteMode} />
        {sync.error && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
            <span>{sync.error}</span>
            <button type="button" className="btn-secondary min-h-9 px-3 py-1 text-sm" onClick={reloadGrow}>
              読み込み直す
            </button>
          </div>
        )}
      </div>
      {/* 会社を切りかえたら画面を作り直し、前の会社の書きかけが新しい会社に保存されないようにする */}
      <Fragment key={orgId ?? "local"}>{children}</Fragment>
    </>
  );
}
