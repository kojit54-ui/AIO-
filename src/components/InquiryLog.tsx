"use client";

// ホームの「お問い合わせの記録」。記事を読んだ人から問い合わせが来たら、スマホで3回押すくらいで残せる。
// 月ごとの件数・受注・受注金額と、どの記事から来たかを見せ、続けるかの判断と効果の実証に使う（2026-12-14 田村さん）。

import Link from "next/link";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/fun";
import { Notice } from "@/components/ui";
import { addInquiry, deleteInquiry, loadInquiries, updateInquiry, type InquiryStore } from "@/lib/inquiries/browser";
import { CHANNEL_LABEL, MAX_NOTE, OUTCOME_LABEL, SOURCES, SOURCE_LABEL, byArticle, bySource, inMonth, parseYen, summarize, todayJst, yen, type Inquiry, type InquiryChannel, type InquiryOutcome, type InquirySource } from "@/lib/inquiries/summary";

export interface InquiryArticle {
  id: string;
  title: string;
}

export function InquiryLog({ orgId, month, articles, onCount }: { orgId: string; month: string; articles: InquiryArticle[]; onCount?: (n: number) => void }) {
  const [list, setList] = useState<Inquiry[] | null>(null);
  const [store, setStore] = useState<InquiryStore>("device");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [party, setParty] = useState(0);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let alive = true;
    loadInquiries(orgId)
      .then((r) => {
        if (!alive) return;
        setList(r.list);
        setStore(r.store);
        onCount?.(r.list.length);
      })
      .catch((e: Error) => alive && (setError(e.message), setList([])));
    return () => {
      alive = false;
    };
    // onCount は親が毎回作り直すので、会社が変わったときだけ読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  if (!list) return null;
  const month_ = inMonth(list, month);
  const m = summarize(month_);
  const all = summarize(list);
  const titleOf = (id: string | null) => (id ? (articles.find((a) => a.id === id)?.title ?? "（消した記事）") : "見た記事は分からない");
  const top = byArticle(list).slice(0, 3);
  const sources = bySource(list);
  const shown = showAll ? list : list.slice(0, 5);

  const save = (next: Inquiry[]) => {
    setList(next);
    onCount?.(next.length);
  };

  return (
    <section className="card animate-rise space-y-3" aria-labelledby="inquiry-heading">
      {party > 0 && <Confetti key={party} count={60} />}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="inquiry-heading" className="text-lg font-black">
          📞 お問い合わせの記録
        </h2>
        <span className="text-xs text-muted">記事を読んだ人からの問い合わせを、ご自分で残します</span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="今月の件数" value={`${m.count}件`} />
        <Stat label="そのうち受注" value={`${m.won}件`} />
        <Stat label="受注金額" value={m.wonYen ? yen(m.wonYen) : "—"} small />
      </div>
      {all.count > m.count && (
        <p className="text-sm text-muted">
          これまでの合計：問い合わせ {all.count}件・受注 {all.won}件{all.wonYen ? `・${yen(all.wonYen)}` : ""}
        </p>
      )}
      {sources.length > 0 && (
        <div className="rounded-2xl bg-canvas px-3 py-2 text-sm" data-testid="inquiry-sources">
          <p className="text-xs font-black text-brand-dark">どこで知って連絡をくれたか（これまで）</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {sources.map((x, i) => (
              <li key={x.source} className={`animate-pop rounded-full px-3 py-0.5 font-bold ${x.source === "ai" ? "bg-sun text-ink" : "bg-surface"}`} style={{ animationDelay: `${i * 0.05}s` }}>
                {SOURCE_LABEL[x.source]} {x.count}件{x.won ? `（受注${x.won}）` : ""}
              </li>
            ))}
          </ul>
          {all.fromAi > 0 && <p className="mt-1 text-xs text-muted">AIで知ったというお問い合わせが来ています。</p>}
        </div>
      )}
      {top.length > 0 && (
        <div className="rounded-2xl bg-canvas px-3 py-2 text-sm">
          <p className="text-xs font-black text-brand-dark">問い合わせが来た記事</p>
          <ul className="mt-1 space-y-0.5">
            {top.map((t) => (
              <li key={t.articleId} className="flex gap-2">
                <Link href={`/articles/${t.articleId}`} className="min-w-0 flex-1 truncate underline">
                  {titleOf(t.articleId)}
                </Link>
                <span className="shrink-0 font-bold">
                  {t.count}件{t.won ? `（受注${t.won}）` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <Notice tone="warn" title={error} />}
      {open ? (
        <InquiryForm
          articles={articles}
          onCancel={() => setOpen(false)}
          onSave={async (i) => {
            setError(null);
            try {
              const saved = await addInquiry(orgId, store, i);
              save([saved, ...list].sort((a, b) => b.receivedOn.localeCompare(a.receivedOn)));
              setOpen(false);
              setParty((n) => n + 1);
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        />
      ) : (
        <button type="button" className="btn-primary min-h-12 w-full text-lg" onClick={() => setOpen(true)}>
          🎉 お問い合わせが来た！記録する
        </button>
      )}

      {list.length === 0 ? (
        <p className="text-sm text-muted">まだ記録はありません。記事を載せたあと、「ホームページを見て」と連絡が来たら、ここに残してください。どの記事が効いたかが分かり、次に書く記事の参考になります。</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((i) => (
            <InquiryRow
              key={i.id}
              item={i}
              title={titleOf(i.articleId)}
              onChange={async (patch) => {
                setError(null);
                try {
                  await updateInquiry(orgId, store, i.id, patch);
                  save(list.map((x) => (x.id === i.id ? { ...x, ...patch } : x)));
                  if (patch.outcome === "won") setParty((n) => n + 1);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
              onDelete={async () => {
                setError(null);
                try {
                  await deleteInquiry(orgId, store, i.id);
                  save(list.filter((x) => x.id !== i.id));
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            />
          ))}
          {list.length > 5 && !showAll && (
            <li>
              <button type="button" className="text-sm font-bold text-brand-dark underline" onClick={() => setShowAll(true)}>
                ほかの{list.length - 5}件も見る
              </button>
            </li>
          )}
        </ul>
      )}
      {store === "device" && list.length > 0 && <p className="text-xs text-muted">いまは、この端末に保存しています（ほかの端末では見えません）。</p>}
    </section>
  );
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-2xl bg-sun-soft/60 px-2 py-2">
      <p className="text-[0.7rem] font-bold leading-tight text-muted">{label}</p>
      <p className={`font-black tabular-nums ${small ? "text-base" : "text-2xl"}`}>{value}</p>
    </div>
  );
}

const CHANNELS: InquiryChannel[] = ["phone", "form", "mail", "other"];
type SourceChoice = InquirySource | "none";
const SOURCE_CHOICES: SourceChoice[] = [...SOURCES, "none"];
const sourceLabel = (v: SourceChoice) => (v === "none" ? "聞いていない" : SOURCE_LABEL[v]);
const OUTCOMES: InquiryOutcome[] = ["talking", "won", "lost"];

function Chips<T extends string>({ value, options, label, onChange }: { value: T; options: T[]; label: (v: T) => string; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} className={`min-h-11 rounded-full border-2 px-4 text-sm font-bold ${value === o ? "border-brand bg-brand text-white" : "border-line bg-surface"}`} onClick={() => onChange(o)}>
          {label(o)}
        </button>
      ))}
    </div>
  );
}

function InquiryForm({ articles, onSave, onCancel }: { articles: InquiryArticle[]; onSave: (i: Omit<Inquiry, "id">) => Promise<void>; onCancel: () => void }) {
  const [receivedOn, setReceivedOn] = useState(todayJst());
  const [articleId, setArticleId] = useState<string>("");
  const [channel, setChannel] = useState<InquiryChannel>("phone");
  const [source, setSource] = useState<SourceChoice>("none");
  const [outcome, setOutcome] = useState<InquiryOutcome>("talking");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const amountYen = parseYen(amount);
  const badAmount = outcome === "won" && amount.trim() !== "" && amountYen === null;
  return (
    <form
      className="space-y-3 rounded-2xl border-2 border-sun bg-sun-soft/40 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (badAmount) return;
        setBusy(true);
        await onSave({ receivedOn, articleId: articleId || null, channel, foundVia: source === "none" ? null : source, outcome, amountYen: outcome === "won" ? amountYen : null, note: note.trim().slice(0, MAX_NOTE) });
        setBusy(false);
      }}
    >
      <p className="font-black">おめでとうございます！分かる所だけで大丈夫です。</p>
      <div>
        <span className="field-label">どこで知って連絡をくれましたか（聞けたら）</span>
        <Chips value={source} options={SOURCE_CHOICES} label={sourceLabel} onChange={setSource} />
        <p className="mt-1 text-xs text-muted">電話なら「何でお知りになりましたか？」と聞いてみてください。AIに紹介されて来たかが分かり、記事の効果を確かめられます。</p>
      </div>
      <label className="block">
        <span className="field-label">どの記事を見て連絡が来ましたか</span>
        <select className="field" value={articleId} onChange={(e) => setArticleId(e.target.value)}>
          <option value="">分からない・聞いていない</option>
          {articles.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>
      </label>
      <div>
        <span className="field-label">連絡の方法</span>
        <Chips value={channel} options={CHANNELS} label={(v) => CHANNEL_LABEL[v]} onChange={setChannel} />
      </div>
      <div>
        <span className="field-label">いまの様子</span>
        <Chips value={outcome} options={OUTCOMES} label={(v) => OUTCOME_LABEL[v]} onChange={setOutcome} />
      </div>
      {outcome === "won" && (
        <label className="block">
          <span className="field-label">受注金額（分かれば。例：5万、50000）</span>
          <input className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="例：5万" />
          {badAmount && <span className="text-sm text-danger">「5万」や「50000」のように入れてください</span>}
        </label>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-bold text-brand-dark">日付やメモを入れる（なくても大丈夫）</summary>
        <div className="mt-2 space-y-2">
          <label className="block">
            <span className="field-label">連絡が来た日</span>
            <input type="date" className="field" value={receivedOn} max={todayJst()} onChange={(e) => setReceivedOn(e.target.value || todayJst())} />
          </label>
          <label className="block">
            <span className="field-label">メモ（相手の名前や電話番号は書かないでください）</span>
            <input className="field" maxLength={MAX_NOTE} value={note} onChange={(e) => setNote(e.target.value)} placeholder="例：図面なしの軸1本の相談" />
          </label>
        </div>
      </details>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-primary min-h-12 flex-1" disabled={busy || badAmount}>
          {busy ? "記録しています…" : "記録する"}
        </button>
        <button type="button" className="btn-secondary min-h-12" onClick={onCancel}>
          やめる
        </button>
      </div>
    </form>
  );
}

function InquiryRow({ item, title, onChange, onDelete }: { item: Inquiry; title: string; onChange: (p: Partial<Pick<Inquiry, "outcome" | "amountYen" | "foundVia">>) => Promise<void>; onDelete: () => Promise<void> }) {
  const [edit, setEdit] = useState(false);
  const [amount, setAmount] = useState(item.amountYen ? String(item.amountYen) : "");
  const [confirmDel, setConfirmDel] = useState(false);
  const tone = item.outcome === "won" ? "bg-ok-soft" : item.outcome === "lost" ? "bg-canvas text-muted" : "bg-surface";
  return (
    <li className={`rounded-2xl border border-line px-3 py-2 text-sm ${tone}`}>
      <div className="flex flex-wrap items-center gap-x-2">
        <span className="font-bold tabular-nums">{item.receivedOn.slice(5).replace("-", "/")}</span>
        <span>{CHANNEL_LABEL[item.channel]}</span>
        {item.foundVia && <span className={`rounded-full px-2 text-xs font-bold ${item.foundVia === "ai" ? "bg-sun" : "bg-canvas"}`}>{SOURCE_LABEL[item.foundVia]}で知った</span>}
        <span className="rounded-full bg-sun-soft px-2 text-xs font-black">{OUTCOME_LABEL[item.outcome]}</span>
        {item.outcome === "won" && item.amountYen ? <span className="font-black">{yen(item.amountYen)}</span> : null}
        <button type="button" className="ml-auto text-xs font-bold text-brand-dark underline" onClick={() => setEdit(!edit)}>
          {edit ? "とじる" : "直す"}
        </button>
      </div>
      <p className="truncate text-xs text-muted">{title}{item.note ? `・${item.note}` : ""}</p>
      {edit && (
        <div className="mt-2 space-y-2">
          <Chips value={item.outcome} options={OUTCOMES} label={(v) => OUTCOME_LABEL[v]} onChange={(v) => void onChange({ outcome: v })} />
          <div>
            <p className="text-xs font-bold text-muted">どこで知ったか</p>
            <Chips value={item.foundVia ?? "none"} options={SOURCE_CHOICES} label={sourceLabel} onChange={(v) => void onChange({ foundVia: v === "none" ? null : v })} />
          </div>
          {item.outcome === "won" && (
            <div className="flex gap-2">
              <input className="field flex-1" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="受注金額（例：5万）" aria-label="受注金額" />
              <button type="button" className="btn-secondary" disabled={amount.trim() !== "" && parseYen(amount) === null} onClick={() => void onChange({ amountYen: parseYen(amount) })}>
                入れる
              </button>
            </div>
          )}
          {confirmDel ? (
            <p className="flex flex-wrap items-center gap-2 text-xs">
              この記録を消しますか？
              <button type="button" className="font-bold text-danger underline" onClick={() => void onDelete()}>
                消す
              </button>
              <button type="button" className="underline" onClick={() => setConfirmDel(false)}>
                やめる
              </button>
            </p>
          ) : (
            <button type="button" className="text-xs text-muted underline" onClick={() => setConfirmDel(true)}>
              まちがえて記録したので消す
            </button>
          )}
        </div>
      )}
    </li>
  );
}
