"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ShioriTalk } from "@/components/talk";
import { WaitingScreen } from "@/components/WaitingScreen";
import { Notice, PageSkeleton } from "@/components/ui";
import { useStore } from "@/mock/store";
import { AioMeter, AioWhy, Cheer, WhyAio } from "@/prototype/components";
import { type AioPoint, HEARING_QUESTIONS, type HearingAnswer, collectedAio, deepDiveWhy, isAnswerDone, nextDeepDive, pendingDeepDive, resumeIndex, withNewText, MAX_ANSWER, MAX_AI_DEEP_DIVES, MAX_DEEP_DIVES, hearingCheer, hearingProgress } from "@/prototype/growth";
import { growActions, useGrow, useGrowSync } from "@/prototype/store";
import { type TryCarry, clearTryCarry, loadTryCarry } from "@/lib/tryoutCarry";
import { hearingFillsFromKnowledge } from "@/lib/growth/knowledgeToHearing";

/**
 * 顧客が1問ずつ答えるヒアリング。答えるたびに、AIが聞く理由を添えて深掘りの質問を返す（1問につき4回まで。2026-11-02）。
 * 本物のデータ（remote）ではAIが答えを読んで聞き、試作（local）では決まった深掘りを返す
 */
export default function HearingPage() {
  const g = useGrow();
  const sync = useGrowSync();
  const { user, db } = useStore();
  const ai = sync.mode === "remote" && !!user;
  const orgId = user?.organizationIds[0];
  const [thinking, setThinking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [deep, setDeep] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [cheer, setCheer] = useState<AioPoint | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // 30秒でためすで入れた会社のこと（本人が覚えておくを選んだときだけ、このブラウザにある）
  const [carry, setCarry] = useState<TryCarry | null>(null);
  const [carried, setCarried] = useState(false);
  // 取り込んだ知識で答えが分かった質問（飛ばした数と、自分で答えると決めたか）
  const [skipped, setSkipped] = useState<string[] | null>(null);
  const [ownWords, setOwnWords] = useState(false);
  const starsKey = `cotam-hearing-stars-v1:${orgId ?? "local"}`;
  const [starsSeen, setStarsSeen] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setStarsSeen(Number(window.localStorage.getItem(starsKey)) || 0);
      } catch {
        // 覚えられなくても答えられる
      }
    }, 0);
    return () => clearTimeout(t);
  }, [starsKey]);
  useEffect(() => {
    const t = setTimeout(() => setCarry(loadTryCarry()), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step, deep]);
  // 答えた回数のいちばん多かった数を覚える（⭐を減らさないため）
  const answeredNow = Object.values(g.answers).reduce((n, a) => n + (a.text.trim() && !a.draft ? 1 : 0) + a.followUps.filter((f) => f.answer.trim()).length, 0);
  useEffect(() => {
    if (!g.ready || answeredNow <= starsSeen) return;
    try {
      window.localStorage.setItem(starsKey, String(answeredNow));
    } catch {
      // 覚えられなくても答えられる
    }
    const t = setTimeout(() => setStarsSeen(answeredNow), 0);
    return () => clearTimeout(t);
  }, [g.ready, answeredNow, starsSeen, starsKey]);

  if (!g.ready) return <PageSkeleton />;
  const total = HEARING_QUESTIONS.length;
  // 最初は、まだ答えていない問いか、深掘りが残っている問いから始める（読み込み直しても続きから）
  const current = step ?? resumeIndex(g.answers);
  const done = current >= total;

  if (done) {
    return (
      <main className="page max-w-3xl space-y-4">
        <Notice tone="ok" title="答え終わりました">
          おつかれさまでした！AIに「どこの、どんな会社か」を伝える材料がそろいました。この内容をもとに、しおりが書く記事をおすすめします。会社のことは最初の1回だけです。来月からは聞き直さず、記事の質問（3分ほど）だけで書けます。変わったときは、あとから直せます。
        </Notice>
        <div className="flex flex-wrap gap-2">
          <Link href="/prototype/plan" className="btn-primary">
            書く記事を決める
          </Link>
          <button type="button" className="btn-secondary" onClick={() => go(0)}>
            答えを見直す
          </button>
        </div>
      </main>
    );
  }

  const q = HEARING_QUESTIONS[current];
  const saved: HearingAnswer = g.answers[q.id] ?? { questionId: q.id, text: "", followUps: [] };
  const activeDeep = deep ?? (step === null && !saved.draft ? nextDeepDive(q, saved) : null);
  const value = step === null && !activeDeep ? saved.text : text;
  // 深掘りの何回目か。深掘りでもバーと励ましが進むようにする（2026-11-03 田村さん「バーが増えないと嫌になる」）
  const maxDeep = ai ? MAX_AI_DEEP_DIVES : MAX_DEEP_DIVES;
  const deepNo = activeDeep ? saved.followUps.length + (pendingDeepDive(saved) ? 0 : 1) : 0;
  const progress = hearingProgress(current, total, deepNo, maxDeep);
  const answeredTimes = Object.values(g.answers).reduce((n, a) => n + (a.text.trim() && !a.draft ? 1 : 0) + a.followUps.filter((f) => f.answer.trim()).length, 0);
  // 取り込んだ内容で飛ばした質問があっても、残りの数が合うように数える
  const remaining = HEARING_QUESTIONS.filter((x) => !isAnswerDone(x, g.answers[x.id])).length || total - current;
  // いまの問いを除いた残り（1問目に答えた直後に「あと8問」と出ていた。2026-12-13）
  const remainingAfter = HEARING_QUESTIONS.filter((x, i) => i !== current && !isAnswerDone(x, g.answers[x.id])).length;
  const cheerLine = hearingCheer({ remaining, deepNo, count: answeredTimes });
  // ⭐は答えた回数。答え直しても減らさない（減ると「減点された」と感じる。2026-12-13）
  const stars = Math.max(answeredTimes, starsSeen);
  // 全体のめやす（1問1分半）。「あと何分か」が分からないと不安になる
  const minutesLeft = Math.max(1, Math.round((remainingAfter + (activeDeep ? 0.5 : 1)) * 1.5));

  function go(to: number, cheerFor: AioPoint | null = null) {
    setCheer(cheerFor);
    setStep(to);
    setDeep(null);
    setText(to < total ? (g.answers[HEARING_QUESTIONS[to].id]?.text ?? "") : "");
  }

  /** AIに次の深掘りを聞く。質問が来たら答え待ちとして保存して true を返す。要らない・失敗したら深掘りを終える */
  async function askAi(next: HearingAnswer): Promise<boolean> {
    if (!ai || !orgId) return false;
    setThinking(true);
    setAiError(null);
    try {
      const res = await fetch(`/api/organizations/${encodeURIComponent(orgId)}/hearing-follow-up`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ questionId: q.id, answer: { text: next.text, followUps: next.followUps }, idempotencyKey: crypto.randomUUID() }),
      }).catch(() => null);
      const json = ((await res?.json().catch(() => null)) ?? {}) as { followUp?: { question: string; why: string; example?: string } | null; message?: string };
      if (res?.ok && json.followUp) {
        growActions.saveAnswer({ ...next, followUps: [...next.followUps, { question: json.followUp.question, why: json.followUp.why, example: json.followUp.example || undefined, answer: "", pending: true }] });
        setStep(current);
        setDeep(json.followUp.question);
        setText("");
        setCheer(null);
        return true;
      }
      if (!res?.ok) setAiError(json.message ?? "AIが聞き返せませんでした。このまま次へ進めます");
      growActions.saveAnswer({ ...next, deepDiveDone: true });
      return false;
    } finally {
      setThinking(false);
    }
  }

  async function submit(answer = value) {
    if (ai) {
      let next: HearingAnswer;
      if (activeDeep) {
        // 答え待ちの深掘りに答えを入れる。飛ばしたら（空の答え）、この問いではもう聞かない
        const prev = saved.followUps.slice(0, -1);
        const last = saved.followUps[saved.followUps.length - 1];
        next = { ...saved, followUps: [...prev, { question: activeDeep, why: last?.why, example: last?.example, answer: answer.trim() }] };
        if (!answer.trim()) {
          growActions.saveAnswer({ ...next, deepDiveDone: true });
          return go(current + 1);
        }
      } else {
        next = withNewText(saved, value);
      }
      growActions.saveAnswer(next);
      if (!(await askAi(next))) go(current + 1, q.aio);
      return;
    }
    if (activeDeep) {
      // 飛ばした深掘りも空の答えとして残し、読み込み直しても同じ質問を聞き直さない
      const next = { ...saved, followUps: [...saved.followUps, { question: activeDeep, answer: answer.trim() }] };
      growActions.saveAnswer(next);
      const more = answer.trim() ? nextDeepDive(q, next) : null;
      if (more) {
        setStep(current);
        setDeep(more);
        setText("");
        setCheer(null);
      } else go(current + 1, answer.trim() ? q.aio : null);
      return;
    }
    // 答えを書き直したら、深掘りは聞き直す
    const next = withNewText(saved, value);
    growActions.saveAnswer(next);
    const dd = nextDeepDive(q, next);
    if (dd) {
      setStep(current);
      setDeep(dd);
      setText("");
      setCheer(null);
    } else go(current + 1, q.aio);
  }

  return (
    <main className="page max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">会社のことを教える</h1>
        <p className="text-muted">文章を考える必要はありません。短い言葉や箇条書きで大丈夫です。分からない問いは「あとで答える」で進めます。会社のことを聞くのは最初の1回だけで、来月からは記事の質問だけです。</p>
      </div>

      <div className="space-y-2">
        <div className="flex items-end justify-between gap-2 text-sm text-muted">
          <span className="font-bold text-ink">
            {current + 1}問目 / {total}問{deepNo > 0 && <span className="font-normal text-muted">（もう少しだけ {deepNo}回目）</span>}
          </span>
          <span key={stars} className="animate-pop rounded-full bg-sun-soft px-3 py-0.5 font-bold text-ink" aria-label={`答えた回数 ${stars}回`}>
            ⭐ {stars}
          </span>
        </div>
        <div className="flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.round(progress * 10) / 10} aria-label="答えた進み具合">
          {HEARING_QUESTIONS.map((x, i) => (
            <div key={x.id} className="h-3 flex-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${Math.min(1, Math.max(0, progress - i)) * 100}%` }} />
            </div>
          ))}
        </div>
        <p key={cheerLine} className="animate-rise text-sm font-bold text-brand-dark" aria-live="polite">
          {cheerLine}
        </p>
        <p className="text-xs text-muted">
          {/* 全部答えたあとの見直しで「これが最後の質問です」と出ていた（2026-12-14 お客様役の通し） */}
          {HEARING_QUESTIONS.every((x) => isAnswerDone(x, g.answers[x.id])) ? "見直し中です。直したい所だけ直して「次へ」で進めます" : `${remainingAfter === 0 ? "これが最後の質問です" : `このあと ${remainingAfter}問`}・全体であと約${minutesLeft}分`}
          {activeDeep && `・この質問の「もう少しだけ」は多くてあと${Math.max(0, maxDeep - deepNo)}回`}
        </p>
      </div>

      {!ownWords && !skipped && (() => {
        const notes = (db.knowledgeNotes ?? []).filter((n) => n.organizationId === orgId);
        const fills = hearingFillsFromKnowledge(notes, g.answers);
        if (!fills.length) return null;
        const labels = fills.map((f) => HEARING_QUESTIONS.find((x) => x.id === f.questionId)?.label ?? f.questionId);
        return (
          <div className="card animate-pop space-y-3 border-2 border-brand bg-brand-soft/40">
            <ShioriTalk mood="jersey-cheer" lines={[`取り込んでくれた内容で、${fills.length}問は答えが分かりました！`, "この質問は飛ばして、残りだけ聞きますね。中身はあとから「答えを見直す」で直せます。"]} />
            <ul className="space-y-1 text-sm">
              {fills.map((f, i) => (
                <li key={f.questionId} className="rounded-2xl bg-white/70 px-3 py-2">
                  <span className="font-bold">✓ {labels[i]}</span>
                  <span className="block truncate text-muted">{f.text}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary min-h-14 text-lg"
                onClick={() => {
                  for (const f of fills) growActions.saveAnswer({ questionId: f.questionId, text: f.text.slice(0, MAX_ANSWER), followUps: [], draft: false, deepDiveDone: true });
                  setSkipped(labels);
                  setStep(null);
                  setDeep(null);
                  setText("");
                }}
              >
                {fills.length}問を飛ばして、残りに答える
              </button>
              <button type="button" className="btn-secondary" onClick={() => setOwnWords(true)}>
                自分の言葉で答える
              </button>
            </div>
          </div>
        );
      })()}
      {skipped && <Notice tone="ok" title={`${skipped.length}問を、取り込んだ内容で答えました`}>{skipped.join("・")}。残りの質問だけ答えてください。</Notice>}
      {carry && (() => {
        // まだ答えていない問いにだけ、途中の答えとして入れる（「次へ」を押すまで決まらない）
        const fill = [
          { id: "business", text: carry.job },
          { id: "area", text: carry.region },
          { id: "strengths", text: carry.story ? `最近うれしかった仕事：${carry.story}` : "" },
        ].filter((f) => f.text.trim() && !g.answers[f.id]?.text.trim());
        if (!fill.length) return null;
        return (
          <div className="card space-y-3 border-2 border-sun bg-sun-soft">
            <ShioriTalk mood="idea" lines={["30秒でためすで教えてくれたことを、ここに入れましょうか？", "入れたあとで直せます。"]} />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  for (const f of fill) growActions.saveAnswer({ questionId: f.id, text: f.text.slice(0, MAX_ANSWER), followUps: [], draft: true });
                  clearTryCarry();
                  setCarry(null);
                  setCarried(true);
                  setStep(null);
                  setText("");
                }}
              >
                入れる
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  clearTryCarry();
                  setCarry(null);
                }}
              >
                使わない
              </button>
            </div>
          </div>
        );
      })()}
      {carried && <Notice tone="ok" title="30秒でためすの内容を入れました">「どんなお仕事」「地域」「選ばれる理由」に入っています。見直して「次へ」を押してください。</Notice>}
      {cheer && <Cheer point={cheer} />}
      {aiError && <Notice tone="warn" title={aiError} />}
      {thinking && (
        <WaitingScreen
          label="しおりが答えを読んでいます"
          note="答えを読んで、もう少し聞きたいことがあるか考えています。答えは保存されています。"
          focus={{ question: q.label, point: q.aio, progress: `${current + 1}問目 / ${total}問・⭐ ${stars}`, remaining: remainingAfter }}
        />
      )}

      <form
        className="card space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim() || activeDeep) submit();
        }}
      >
        {activeDeep ? (
          <>
            {/* 前の深掘りの答えも見えるようにする（答えると画面から消えて「消えたのか」と不安になった。2026-12-13） */}
            <div className="space-y-1.5 rounded-lg bg-canvas px-3 py-2 text-sm">
              <p className="text-muted">{q.label}</p>
              <p className="whitespace-pre-wrap">{saved.text}</p>
              {saved.followUps
                .filter((f) => !f.pending && f.answer.trim())
                .map((f, i) => (
                  <div key={i} className="border-t border-line pt-1.5">
                    <p className="text-muted">{f.question}</p>
                    <p className="whitespace-pre-wrap">{f.answer}</p>
                  </div>
                ))}
              <p className="text-xs font-bold text-ok">✓ ここまでの答えは保存されています</p>
            </div>
            <ShioriTalk
              mood="think"
              className="rounded-2xl bg-ok-soft px-3 pt-2"
              lines={[`いいですね！もう少しだけ教えてください（${deepNo}回目・多くて${maxDeep}回まで）`, `なぜ聞くの？　${deepDiveWhy(q, saved)}`]}
            />
            <div>
              <label htmlFor="answer" className="field-label text-lg">
                {activeDeep}
              </label>
              <textarea maxLength={MAX_ANSWER} id="answer" ref={inputRef} className="field min-h-28" placeholder={pendingDeepDive(saved)?.example || "例：去年の秋、近くの工場から。壊れた部品の現物だけを持って相談に来られた"} value={value} onChange={(e) => setText(e.target.value)} />
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="answer" className="field-label text-lg">
              {q.label}
            </label>
            <p id="answer-example" className="mb-1 whitespace-pre-wrap text-sm text-muted">
              {q.example}
            </p>
            <p id="answer-tip" className="mb-2 rounded-md bg-brand-soft px-3 py-2 text-sm text-brand-dark">
              コツ：{q.tip}
            </p>
            <div className="mb-2">
              <AioWhy point={q.aio} />
            </div>
            <textarea maxLength={MAX_ANSWER}
              id="answer"
              ref={inputRef}
              aria-describedby="answer-example answer-tip"
              className="field min-h-36"
              placeholder={q.example}
              value={value}
              onChange={(e) => {
                // 書いている途中の答えも保存し、ほかの画面へ移っても消えないようにする
                setStep(current);
                setText(e.target.value);
                growActions.saveAnswer({ ...withNewText(saved, e.target.value), draft: true });
              }}
            />
          </div>
        )}

        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => (activeDeep ? go(current) : go(Math.max(0, current - 1)))} disabled={current === 0 && !activeDeep}>
              戻る
            </button>
            <button type="button" className="btn-secondary" disabled={thinking} onClick={() => (activeDeep ? submit("") : go(current + 1))}>
              {activeDeep ? "この話はここまでにする" : "あとで答える"}
            </button>
          </div>
          <button type="submit" className="btn-primary" disabled={!value.trim() || thinking}>
            {thinking ? "しおりが答えを読んでいます…" : "次へ"}
          </button>
        </div>
        <p className="text-sm text-muted">答えは自動で保存されています。途中でやめても、次は続きから始まります。</p>
      </form>

      <AioMeter points={HEARING_QUESTIONS.map((x) => x.aio)} collected={collectedAio(HEARING_QUESTIONS, (id) => !!g.answers[id]?.text.trim())} />
      {current === 0 && !activeDeep && <WhyAio compact />}

      <Link href="/prototype" className="inline-block text-brand-dark underline">
        ホームへ戻る（答えは保存されています）
      </Link>
    </main>
  );
}
