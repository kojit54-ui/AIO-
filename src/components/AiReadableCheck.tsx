"use client";

// AIがホームページを読めるかの点検と、AIがよく参考にするサイト（2026-12-19、国内外のAIOサービス調査から取り入れ）。
// docs/COMPETITOR_RESEARCH.md。しおり通信の「AIに紹介されているか」の下に出す。

import { useState } from "react";
import { Notice } from "@/components/ui";
import { type AiReadableResult, readableAdvice, requestToWebCompany } from "@/lib/growth/aiReadable";
import { frequentSources } from "@/lib/growth/mentionQuestions";
import { ApiError, type MockDb, useStore } from "@/mock/store";

/** 会社のサイトのURLの見当（Search Console でつないだサイト → 公開した記事のURL） */
export function guessSiteUrl(db: MockDb, orgId: string): string {
  const sc = (db.searchConsole ?? []).find((x) => x.organizationId === orgId)?.siteUrl;
  if (sc) return sc.startsWith("sc-domain:") ? `https://${sc.slice("sc-domain:".length)}/` : sc;
  const published = db.articles.find((a) => a.organizationId === orgId && a.publishedUrl)?.publishedUrl;
  if (!published) return "";
  try {
    return `${new URL(published).origin}/`;
  } catch {
    return "";
  }
}

export function AiReadableCheck({ db, orgId }: { db: MockDb; orgId: string }) {
  const { api } = useStore();
  const [url, setUrl] = useState(() => guessSiteUrl(db, orgId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiReadableResult | null>(null);
  const [copied, setCopied] = useState(false);
  const mentions = (db.aioMentions ?? []).filter((m) => m.organizationId === orgId);
  const sources = frequentSources(mentions, [url, guessSiteUrl(db, orgId), ...db.articles.filter((a) => a.organizationId === orgId).map((a) => a.publishedUrl)]);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      setResult(await api.checkAiReadable(orgId, url));
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError ? err.message : "調べられませんでした。少し待ってからもう一度お試しください");
    }
    setBusy(false);
  }

  const request = result ? requestToWebCompany(result) : null;
  const searchBots = result?.bots.filter((b) => b.role === "search") ?? [];
  const trainingBlocked = result?.bots.filter((b) => b.role === "training" && !b.allowed) ?? [];

  return (
    <>
      {sources.length > 0 && (
        <div className="space-y-2 rounded-2xl border-2 border-brand-soft p-3" data-testid="frequent-sources">
          <p className="font-black">AIがよく参考にしているサイト</p>
          <p className="text-sm text-muted">これまでのチェックで、AIが答えを作るときに何度も見ていたサイトです。業界の一覧や組合・展示会のページなら、あなたの会社が載っているか確かめてみましょう。載っていなければ、掲載をお願いできることがあります。</p>
          <ol className="space-y-1 text-sm">
            {sources.map((s, i) => (
              <li key={s.domain} className="animate-rise flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2" style={{ animationDelay: `${i * 0.05}s` }}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="truncate text-brand-dark underline">
                  {s.name}
                </a>
                <span className="shrink-0 text-xs text-muted">{s.count}回</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <form className="space-y-2 rounded-2xl border-2 border-brand-soft p-3" onSubmit={check} aria-labelledby="readable-heading">
        <p id="readable-heading" className="font-black">
          AIが、あなたのホームページを読めるか確かめる
        </p>
        <p className="text-sm text-muted">ホームページの設定で、AIの検索用のロボットを知らないうちに止めていることがあります。止めていると、記事を書いてもAIの答えに出にくくなります。AIは使わないので、何回でも調べられます。</p>
        <label className="field-label text-sm" htmlFor="readable-url">
          会社のホームページのURL
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input id="readable-url" className="field w-full" inputMode="url" placeholder="https://www.example.co.jp" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="submit" className="btn-secondary shrink-0" disabled={busy || !url.trim()}>
            {busy ? "調べています…" : "調べる"}
          </button>
        </div>
        {error && <Notice tone="warn" title={error} />}
        {result && (
          <div className="animate-rise space-y-2" data-testid="readable-result">
            {result.isSample && <p className="rounded-xl bg-sun-soft px-3 py-1 text-xs font-bold">サンプル（試作の画面なので、実際のサイトは開いていません）</p>}
            {readableAdvice(result).map((a) => (
              <Notice key={a.text} tone={a.tone} title={a.text} />
            ))}
            <p className="text-xs text-muted">設定の一部を確かめた結果です。直しても、読み取りや紹介を保証するものではありません。</p>
            {result.pageOk && (
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                {searchBots.map((b, i) => (
                  <li key={b.token} className={`animate-pop flex items-center justify-between gap-2 rounded-xl px-3 py-2 ${b.allowed ? "bg-ok-soft" : "bg-warn-soft"}`} style={{ animationDelay: `${i * 0.05}s` }}>
                    <span>{b.label}</span>
                    <span className="shrink-0 font-black">{b.allowed ? "読めます" : "止められています"}</span>
                  </li>
                ))}
              </ul>
            )}
            {request && (
              <div className="space-y-1">
                <p className="text-sm font-bold">ホームページを作った会社に送る文</p>
                <pre className="whitespace-pre-wrap rounded-xl bg-canvas p-3 text-xs">{request}</pre>
                <button type="button" className="btn-secondary min-h-10 px-4 text-sm" onClick={() => navigator.clipboard.writeText(request).then(() => setCopied(true), () => setCopied(false))}>
                  {copied ? "写しました" : "この文を写す"}
                </button>
              </div>
            )}
            {result.pageOk && trainingBlocked.length > 0 && <p className="text-xs text-muted">{trainingBlocked.map((b) => b.label).join("・")}のロボットは止められています。学習用なので、AIの答えに出るかには直接は関わりません。そのままで大丈夫です。</p>}
          </div>
        )}
      </form>
    </>
  );
}
