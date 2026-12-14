"use client";

import Link from "next/link";
import { WaitingScreen } from "@/components/WaitingScreen";
import { useEffect, useState } from "react";
import { Notice, PageSkeleton } from "@/components/ui";
import { PillarDiagram, PillarExplainer } from "@/prototype/components";
import {
  KIND_LABEL,
  REASON_LABEL,
  SAMPLE_LABEL,
  answersNewerThan,
  canPropose,
  latestAnswerAt,
  planFromProposal,
  sampleProposals,
} from "@/prototype/growth";
import { growActions, useGrow, useGrowSync } from "@/prototype/store";
import { nextKeyword, normalizeRows, sellItemsFromAnswer } from "@/prototype/keywords";
import { ShioriTalk } from "@/components/talk";

export default function PlanPage() {
  const g = useGrow();
  const sync = useGrowSync();
  const remote = sync.mode === "remote";
  const ready = g.ready && canPropose(g.answers);
  const [confirmReset, setConfirmReset] = useState(false);
  const [keepPlan, setKeepPlan] = useState(false);
  // 会社のことを答え直したあとのおすすめ・記事のセットは古い（2026-12-13 答え直しても前の会社の提案のままだった）
  const stamp = latestAnswerAt(g.answers);
  const proposalsStale = !!g.proposals && answersNewerThan(g.answers, g.proposalInfo?.createdAt);
  const planStale = !!g.plan && answersNewerThan(g.answers, g.plan.chosenAt);
  // 本物のデータでは、答えがそろって提案がまだ無いか古ければ、開いただけで新しい提案を作ってもらう（人の手を介さない）
  useEffect(() => {
    if (remote && ready && !g.plan && (!g.proposals || proposalsStale)) growActions.requestProposals({ auto: true, stamp });
  }, [remote, ready, g.plan, g.proposals, proposalsStale, stamp]);
  if (!g.ready) return <PageSkeleton />;
  const propose = () => (remote ? growActions.requestProposals() : growActions.setProposals(sampleProposals(g.answers)));

  if (!canPropose(g.answers)) {
    return (
      <main className="page max-w-3xl space-y-4">
        <h1 className="text-2xl font-bold">書く記事を決める</h1>
        <Notice tone="info" title="先に会社のことを教えてください">
          お仕事、売りたいサービス、お客様、地域の4つに答えると、しおりが書く記事をおすすめできます。
        </Notice>
        <Link href="/prototype/hearing" className="btn-primary">
          会社のことを教える
        </Link>
      </main>
    );
  }

  if (!g.plan) {
    return (
      <main className="page space-y-5">
        <div>
          <h1 className="text-2xl font-bold">書く記事を決める</h1>
          <p className="text-muted">教えてもらった内容から、記事のセットを3つおすすめします。いちばん「書けそう」「売りたい」に近いものを選んでください。選んだセットの中から、毎月1本ずつ書いていきます。</p>
        </div>
        <PillarExplainer />
        {sync.proposing && <WaitingScreen label="しおりがおすすめを考えています" note={proposalsStale ? "会社のことの新しい答えで、おすすめを作り直しています。1分ほどお待ちください。" : "教えてもらった内容と、実際に検索されている言葉から考えています。1分ほどお待ちください。"} />}
        {sync.proposing ? (
          <div className="card flex items-center gap-3" role="status" aria-live="polite">
            <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent motion-reduce:animate-none" aria-hidden="true" />
            <p>しおりが、教えてもらった内容と、実際に検索されている言葉からおすすめを考えています。1分ほどお待ちください。</p>
          </div>
        ) : !g.proposals ? (
          <button type="button" className="btn-primary" onClick={propose}>
            しおりにおすすめを出してもらう
          </button>
        ) : (
          <>
            {remote && g.proposalInfo && !g.proposalInfo.isSample ? (
              <div>
                <h2 className="text-lg font-bold">しおりからのおすすめ</h2>
                <p className="text-sm text-muted">
                  教えてもらった内容{g.proposalInfo.usedResearch ? "と、実際に検索されている言葉" : ""}をもとに、AIが作りました。
                </p>
              </div>
            ) : (
              <p className="text-sm text-warn">おすすめは{SAMPLE_LABEL}。本番では、AIが教えてもらった内容を全部読んで作り、実際に Google で探されている言葉も使います。</p>
            )}
            <ul className="grid gap-3 lg:grid-cols-3">
              {g.proposals.map((p) => (
                <li key={p.id} className="card flex flex-col gap-3">
                  <ul className="flex flex-wrap gap-1" aria-label="このセットのねらい">
                    {p.reasons.map((r) => (
                      <li key={r} className="rounded-full bg-brand-soft px-2 py-0.5 text-sm font-semibold text-brand-dark">
                        {REASON_LABEL[r]}
                      </li>
                    ))}
                  </ul>
                  {/* 単語の並びではなく、読む人の問いの形で見せる（2026-12-13「図面なし 部品 作り直し…」が読みにくかった） */}
                  <div>
                    <p className="text-sm text-muted">{KIND_LABEL.pillar}</p>
                    <p className="text-lg font-bold leading-snug">{p.pillar.question || p.pillar.keyword}</p>
                    {p.pillar.question && <p className="text-xs text-muted">検索される言葉：{p.pillar.keyword}</p>}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted">{KIND_LABEL.cluster}（{p.clusters.length}本）</p>
                    <ul className="list-disc space-y-0.5 pl-5">
                      {p.clusters.map((c) => (
                        <li key={c.id}>{c.question || c.keyword}</li>
                      ))}
                    </ul>
                  </div>
                  <WhyText text={p.why} />
                  <button type="button" className="btn-primary" onClick={() => growActions.choosePlan(planFromProposal(p), p)}>
                    このセットで書いていく
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn-secondary" onClick={propose}>
              ほかのおすすめも見る（1分ほど）
            </button>
          </>
        )}
      </main>
    );
  }

  const rows = g.plan.rows;
  // 決めたあと、次に押すところが分からなかった（2026-11-03 田村さん）。いちばん上で「まず書く1本」を出す
  const next = nextKeyword(normalizeRows(g.plan).filter((r) => !r.parked), g.sellItems ?? sellItemsFromAnswer(g.answers.services?.text ?? ""));
  const first = !rows.some((r) => r.status !== "todo");

  return (
    <main className="page space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">書いていく記事</h1>
          <p className="text-muted">真ん中がまとめ記事、まわりが細かい疑問に答えるくわしい記事です。書いた記事から色が変わります。</p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => setConfirmReset(true)}>
          記事のセットを選び直す
        </button>
      </div>
      {/* ブラウザの確認窓（OK／キャンセル）はシステムっぽく止まりやすいので、画面の中で聞く（2026-12-13） */}
      {(confirmReset || (planStale && !keepPlan)) && (
        <section className="card animate-pop space-y-3 border-2 border-sun bg-sun-soft" aria-live="polite">
          <ShioriTalk
            mood="ask"
            lines={
              planStale && !confirmReset
                ? ["会社のことの答えが変わりました。", "新しい答えに合わせて、記事のセットを選び直しますか？ 書いた記事は消えません。"]
                : ["記事のセットを選び直しますか？", "いまのリストの「やった・まだ」は消えて、新しい答えでおすすめを作り直します。書いた記事は消えません。"]
            }
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setConfirmReset(false);
                growActions.choosePlan(null);
              }}
            >
              選び直す
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setConfirmReset(false);
                setKeepPlan(true);
              }}
            >
              {confirmReset ? "やめておく" : "このままにする"}
            </button>
          </div>
        </section>
      )}
      {next && (
        <section className="flex animate-rise flex-col gap-3 rounded-2xl border-2 border-brand bg-gradient-to-r from-brand-soft to-surface p-4 sm:flex-row sm:items-center" aria-labelledby="first-heading">
          <ShioriTalk mood="cheer" className="w-full min-w-0 sm:flex-1" lines={[first ? "記事のセットが決まりました！さっそく1本目を書きましょう" : "次の1本はこれがおすすめです", `「${next.question || next.keyword}」`]} />
          <h2 id="first-heading" className="sr-only">
            {first ? "まず書く1本" : "次に書く1本"}
          </h2>
          <Link href={`/prototype/write/${next.id}`} className="btn-primary min-h-14 w-full px-6 text-lg sm:w-auto">
            {next.status === "writing" ? "続きを書く →" : "この記事を書く →"}
          </Link>
        </section>
      )}
      <section className="card">
        <PillarDiagram rows={rows.filter((r) => !r.parked)} />
      </section>
      <PillarExplainer />

      <section className="card flex flex-wrap items-center justify-between gap-3" aria-labelledby="sheet-heading">
        <div>
          <h2 id="sheet-heading" className="text-lg font-bold">
            書く記事リスト
          </h2>
          <p className="text-muted">
            {rows.filter((r) => !r.parked).length}本のうち {rows.filter((r) => !r.parked && r.status === "published").length}本 やりました。やった・まだを見ながら、次に書く1本を決められます。
          </p>
        </div>
        <Link href="/prototype/keywords" className="btn-primary">
          書く記事リストを開く
        </Link>
      </section>
    </main>
  );
}

/** おすすめの説明。長いときは2行で切り、押すと全部出す（1案400字あり、3案読むのが重かった。2026-12-13） */
function WhyText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = Array.from(text).length > 80;
  return (
    <div className="text-sm text-muted">
      <p className={open || !long ? "" : "line-clamp-2"}>{text}</p>
      {long && (
        <button type="button" className="font-bold text-brand-dark underline" onClick={() => setOpen(!open)}>
          {open ? "たたむ" : "くわしく読む"}
        </button>
      )}
    </div>
  );
}
