"use client";

// 製造業データベース（お客様向け）。知識表がどれだけあり、いまも増えていて、自社の業種で何に使われているかを見せる
// （2026-12-14 田村さん「利用者の管理画面に知識表やアップデートした内容が見えるように」）。
// 中身の全部は出さない（データが大きい・出典の文を写さない）。数字と、業種に合う例を少しだけ。

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShioriTalk } from "@/components/talk";
import { MFG_KIND_LABEL } from "@/lib/manufacturing/detect";
import type { MfgDatabaseView } from "@/lib/manufacturing";
import type { MfgKind } from "@/lib/manufacturing/types";
import { updateDateLabel } from "@/lib/updates";
import { useStore } from "@/mock/store";

/** お客様に見せる順（記事づくりに近いものから） */
const KIND_ORDER: MfgKind[] = ["question", "buyer", "pain", "case", "success", "term", "trend", "stat"];

const USES = [
  { icon: "💬", title: "しおりの質問", body: "発注する人がよく気にすることから、聞き返しや答えの例を作ります。" },
  { icon: "📝", title: "記事の書き方", body: "うまくいった書き方を参考に、読む人の疑問の順に組み立てます。" },
  { icon: "💡", title: "次に書く記事の候補", body: "同業でよく聞かれることから、まだ書いていない話題を探します。" },
];

export default function DatabasePage() {
  const { db, user } = useStore();
  const org = user?.role === "client_member" ? db.organizations.find((o) => o.id === user.organizationIds[0]) : null;
  const business = org?.profile?.business ?? "";
  const [view, setView] = useState<MfgDatabaseView | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/manufacturing/database", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ business }) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((v: MfgDatabaseView) => alive && setView(v))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [business]);

  // 帯の長さは、見せている期間のいちばん少ない日を短く・いちばん多い日を長くして、増えているのが分かるようにする
  const nums = view?.history.map((h) => h.domestic) ?? [0];
  const max = Math.max(...nums);
  const min = Math.min(...nums);
  const width = (n: number) => (max === min ? 100 : 25 + (75 * (n - min)) / (max - min));

  return (
    <main className="page max-w-2xl space-y-5">
      <Link href="/mypage" className="text-sm text-brand-dark underline">
        マイページへ戻る
      </Link>
      <h1 className="text-2xl font-black sm:text-3xl">製造業データベース</h1>
      <ShioriTalk mood="point" lines={["AIOえらばれ帳独自の、製造業のデータベースです。", "発注する人の疑問や、同業の取り組みを集めて、記事づくりに使っています。いまも週に4回増やしています。"]} />

      {failed && <p className="card text-sm text-muted">いまは読み込めませんでした。少し待ってから開き直してください。</p>}
      {!view && !failed && <p className="card text-sm text-muted">読み込んでいます…</p>}

      {view && (
        <>
          <section className="card space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-brand-soft p-3 text-center">
                <p className="text-xs font-bold text-muted">集めた知識</p>
                <p className="text-3xl font-black tabular-nums">{view.total.toLocaleString("ja-JP")}<span className="text-base">件</span></p>
              </div>
              <div className="rounded-2xl bg-sun-soft p-3 text-center">
                <p className="text-xs font-bold text-muted">業種</p>
                <p className="text-3xl font-black tabular-nums">{view.industries}<span className="text-base">業種</span></p>
              </div>
            </div>
            <p className="text-sm">
              最後に増やした日：<b>{updateDateLabel(view.updatedAt)}</b>
              {view.addedLast30 > 0 && (
                <>
                  ／この30日で <b className="text-ok">+{view.addedLast30.toLocaleString("ja-JP")}件</b>
                </>
              )}
            </p>
          </section>

          {view.mine && (
            <section className="card space-y-3">
              <h2 className="font-black">あなたの業種（{view.mine.industries.slice(0, 3).join("・")}）では</h2>
              <p>
                <b className="text-2xl font-black tabular-nums">{view.mine.count.toLocaleString("ja-JP")}</b>件の知識を、記事づくりに使えます。たとえば、こんなものです。
              </p>
              <ul className="space-y-2">
                {view.mine.examples.map((e) => (
                  <li key={e.kind} className="rounded-2xl border-2 border-line p-3">
                    <span className="mb-1 inline-block rounded-full bg-canvas px-2 py-0.5 text-xs font-bold text-muted">{MFG_KIND_LABEL[e.kind]}</span>
                    <p className="font-bold">{e.title}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card space-y-3">
            <h2 className="font-black">記事づくりで、こう使っています</h2>
            <ul className="space-y-2">
              {USES.map((u) => (
                <li key={u.title} className="flex gap-3">
                  <span className="text-2xl" aria-hidden>
                    {u.icon}
                  </span>
                  <span>
                    <b className="block">{u.title}</b>
                    <span className="text-sm">{u.body}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">集めた話は要点だけを自分たちの言葉でまとめ、ほかの会社の名前や数字を記事にそのまま書くことはありません。</p>
          </section>

          <section className="card space-y-3">
            <h2 className="font-black">集めているもの</h2>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {KIND_ORDER.map((k) => (
                <li key={k} className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2">
                  <span>{MFG_KIND_LABEL[k]}</span>
                  <b className="shrink-0 whitespace-nowrap tabular-nums">{view.counts[k].toLocaleString("ja-JP")}</b>
                </li>
              ))}
            </ul>
          </section>

          <section className="card space-y-3">
            <h2 className="font-black">増え方</h2>
            <ol className="space-y-1.5">
              {view.history.map((h) => (
                <li key={h.date} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-2 text-sm">
                  <span className="text-muted">{updateDateLabel(h.date)}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-canvas" aria-hidden>
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${width(h.domestic)}%` }} />
                  </span>
                  <span className="text-right font-bold tabular-nums">{h.domestic.toLocaleString("ja-JP")}</span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-muted">国の統計・業界の調査・発注する人がよく検索する言葉・AIに引用されたページなどから集めています。</p>
          </section>
        </>
      )}

      <Link href="/updates" className="btn-secondary w-full">
        ✨ サービスの新しくなったことを見る
      </Link>
    </main>
  );
}
