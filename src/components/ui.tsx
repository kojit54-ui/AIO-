"use client";

import Link from "next/link";
import { Shiori, type ShioriMood } from "./fun";
import { WaitingScreen, type WaitingLeave } from "./WaitingScreen";
import type { ArticleStatus } from "@/types/domain";
import { STATUS_LABEL } from "@/lib/workflow";

const STATUS_STYLE: Record<ArticleStatus, string> = {
  drafting: "bg-canvas text-ink border-line",
  in_review: "bg-brand-soft text-brand-dark border-brand-soft",
  changes_requested: "bg-warn-soft text-warn border-warn-soft",
  approved: "bg-ok-soft text-ok border-ok-soft",
  published: "bg-ink text-white border-ink",
};

export function StatusBadge({ status }: { status: ArticleStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-3 py-0.5 text-sm font-semibold ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function SampleNotice({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-2xl border border-warn-soft bg-warn-soft px-3 py-2 text-sm text-warn ${className}`} role="note">
      画面試作のサンプルです。AIはまだ接続していません。文章は回答を並べ替えて作っています。
    </p>
  );
}

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warn" | "danger" | "ok"; title?: string; children?: React.ReactNode }) {
  const style = {
    info: "border-brand-soft bg-brand-soft text-brand-dark",
    warn: "border-warn-soft bg-warn-soft text-warn",
    danger: "border-danger-soft bg-danger-soft text-danger",
    ok: "border-ok-soft bg-ok-soft text-ok",
  }[tone];
  return (
    <div className={`animate-rise rounded-2xl border px-4 py-3 ${style}`} role={tone === "danger" ? "alert" : "status"}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className="text-sm">{children}</div>}
    </div>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse space-y-3" aria-label="読み込み中" role="status">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-5 rounded bg-line" style={{ width: `${90 - i * 12}%` }} />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <main className="page">
      <div className="card">
        <Skeleton lines={5} />
      </div>
    </main>
  );
}

/** 空の画面・止めの画面。しおりが場面に合った表情で案内する */
export function EmptyState({ title, children, action, mood = "bow" }: { title: string; children?: React.ReactNode; action?: React.ReactNode; mood?: ShioriMood }) {
  return (
    <div className="card animate-rise text-center">
      <div className="mx-auto mb-2 w-fit animate-float">
        <Shiori mood={mood} className="h-32 w-auto" />
      </div>
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mt-1 text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Forbidden() {
  return (
    <main className="page">
      <EmptyState mood="sad" title="この記事を表示する権限がありません" action={<Link className="btn-secondary" href="/">ホームへ戻る</Link>}>
        別の会社の記事か、担当から外れた会社の記事です。
      </EmptyState>
    </main>
  );
}

export function NotFound({ what = "記事" }: { what?: string }) {
  return (
    <main className="page">
      <EmptyState mood="sad" title={`${what}が見つかりません`} action={<Link className="btn-secondary" href="/">ホームへ戻る</Link>} />
    </main>
  );
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function monthLabel(ym: string) {
  const [y, m] = ym.split("-");
  return `${y}年${Number(m)}月`;
}

/** 生成中の表示。待ち時間はゲームのような画面とワンポイントコラム（WaitingScreen）。画面を閉じても続く前提の文言にする */
export function GeneratingOverlay({ label, note, leave }: { label: string; note?: string; leave?: WaitingLeave }) {
  return <WaitingScreen label={label} note={note} leave={leave} />;
}

export function Dialog({ title, children, onClose, wide = false }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className={`card my-auto w-full animate-pop ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <h2 id="dialog-title" className="mb-3 text-lg font-bold">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
