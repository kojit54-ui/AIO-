"use client";

// 入口のページ（サービスのご紹介）。ログインしていない人が最初に見る。広告から来た人もここに着く。
// 2026-12-19 田村さん「国内の広告×LPのように、使ってみたくなるを最優先。文字を減らして図解・フロー・アニメで。競合にまだ無い所を押す。LPO」
// → GPT・Gemini・Claude で4回話し合い（/mnt/project-files/lp-2026-12-19/proposal.md）、田村さんの指示で神田昌典さんの新PASONAの順にした。
//   P（いま起きていること）→ A（わかります）→ S（解決のしかた）→ O（ご提案）→ N（向いている会社）→ A（まずは1問）
// - ファーストビューは悩みでなく得の場面から（田村さん「暗い。ベネフィットだよ。ドリルが欲しいんじゃない」）。
//   成果の場面は見せてよいが、必ず「目指す姿・イメージ。紹介や相談の数は約束しない」を添える（docs/DECISIONS.md 2026-12-19）
// - 入口は2つ：登録なしの「記事の書き出し」（/try?mode=quick）と、登録なしの「ホームページの点検」（AIなし・記録なし）。結果の下で受付開始の案内メール
// - 他社名・価格・「勝る」「日本初」は出さない。比べるのは工程のちがいだけで、優劣ではないと書く
// - 料金と条件は隠さない（src/lib/about.ts と同じ）。紙面の書き方は welcome.css（見本をそのまま移した）

import "./welcome.css";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { serviceJsonLd } from "@/lib/about";
import { SiteFooter, SiteHeader, useStartLink } from "@/components/site";
import { useInView } from "@/components/landing";
import { FAQ } from "@/lib/faq";
import type { Column } from "@/lib/column";
import { BRAND_LINE } from "@/lib/brandBook";
import { SIGNUP_HREF, TRY_HREF, isSignupOpen } from "@/lib/signup";
import { WaitlistForm } from "@/components/WaitlistForm";
import { AIO_CHECK_LIST } from "@/lib/aioCheck";
import { ARTICLES_PER_MONTH_LABEL } from "@/lib/articleQuota";
import { MONTHLY_MENTION_CHECKS } from "@/lib/growth/mentionQuestions";
import { type AiReadableResult, readableAdvice, requestToWebCompany } from "@/lib/growth/aiReadable";
import type { MfgShowcase } from "@/lib/manufacturing";

const CHECKS = AIO_CHECK_LIST.length;
const PHOTO_ALT = "工場の一角で、社長が溶接した部品を見せながら、訪ねてきた設計者と笑顔で打ち合わせしている（写真はイメージ）";

type Tool = "write" | "check";

export function Welcome({ makers, columns, asOf }: { makers: MfgShowcase; columns: Column[]; asOf: string }) {
  const { signedIn, href } = useStartLink();
  const [tool, setTool] = useState<Tool>("write");
  const [dockHidden, setDockHidden] = useState(true);
  const heroRef = useRef<HTMLElement>(null);
  const tryRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // スマホの下の「試す」ボタンは、最初の画面・試す所・最後の呼びかけ・下の案内が見えているあいだは隠す
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => seen.set(e.target, e.isIntersecting));
        setDockHidden([...seen.values()].some(Boolean));
      },
      { threshold: 0.1 },
    );
    [heroRef.current, tryRef.current, endRef.current].forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const openCheck = () => setTool("check");

  return (
    <>
      <SiteHeader />
      <div className="lp">
        <main>
          <Hero heroRef={heroRef} onCheck={openCheck} signedIn={signedIn} href={href} />
          <Problem />
          <Affinity />
          <Solution total={makers.total} industries={makers.industries} asOf={asOf} onCheck={openCheck} />
          <Offer tool={tool} setTool={setTool} tryRef={tryRef} />
          <Narrow />
        </main>
        <div ref={endRef}>
          <FinalCall onCheck={openCheck} />
          <ColumnList columns={columns} />
        </div>
        <div className={`dock ${dockHidden ? "hide" : ""}`}>
          <Link className="btn" href={TRY_HREF}>
            登録なしで、記事の書き出しを試す
          </Link>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}

/** 画面に入ったら .in を付ける（ふわっと出す） */
function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.12);
  return (
    <div ref={ref} className={`wrap reveal ${seen ? "in" : ""} ${className}`}>
      {children}
    </div>
  );
}

function Kick({ letter, text, light = false }: { letter: string; text: string; light?: boolean }) {
  return (
    <span className="pasona" style={light ? { color: "var(--brass)" } : undefined}>
      <i style={light ? { background: "var(--brass)", color: "var(--sumi)" } : undefined}>{letter}</i>
      {text}
    </span>
  );
}

function usePrefersStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const t = setTimeout(() => setStill(m.matches), 0);
    return () => clearTimeout(t);
  }, []);
  return still;
}

/* ---------------- ファーストビュー（得の場面から） ---------------- */

function Hero({ heroRef, onCheck, signedIn, href }: { heroRef: React.RefObject<HTMLElement | null>; onCheck: () => void; signedIn: boolean; href: string }) {
  return (
    <section className="hero" ref={heroRef}>
      <div className="wrap">
        <div>
          <Image className="photo-m" src="/welcome/kv-benefit.webp" alt={PHOTO_ALT} width={1200} height={896} sizes="(max-width: 900px) 100vw, 600px" priority />
          <span className="cap-m">写真はイメージです</span>
          <span className="band">製造業の一人親方〜30人の社長へ。得意な仕事で、新しい取引先と出会うために</span>
          <p className="aim">
            目指すのは、こんな相談。<small className="aimnote">架空の活用イメージです。紹介や相談の数は約束しません</small>
          </p>
          <h1 className="k">
            <span className="q" style={{ display: "block" }}>
              「この加工、
            </span>
            <span className="nw q">御社に相談できますか？」</span>
          </h1>
          <span className="k2">
            <span className="nw">まだ出会っていない発注者に、</span>
            <span className="nw">
              <em>その腕が届く</em>ホームページへ。
            </span>
          </span>
          <p className="lead">文章は書かなくて大丈夫。仕事の質問に声か文字で答えると、AIが記事の下書きにします。確かめて、ご自身でホームページに貼ります。</p>
          <div className="ctas">
            <Link className="btn big" href={TRY_HREF}>
              <span className="nw">1問答えて、</span>
              <span className="nw">自社の記事の書き出しを見る →</span>
            </Link>
            <div className="rr">
              <span>登録なし・無料</span>
              <span>メールアドレスも電話番号もいりません</span>
              <span>スマホに話すだけでも答えられます</span>
              <span>体験で入れた内容は保存しません</span>
            </div>
            <a className="ghost" href="#try" onClick={onCheck}>
              ホームページの設定を無料点検 ↓
            </a>
            <span className="micro">AIの読み取りを止める設定がないかを、数秒で調べます</span>
            {signedIn && (
              <Link className="micro" href={href} style={{ textDecoration: "underline" }}>
                ログイン中です。続きから →
              </Link>
            )}
          </div>
          <PriceLine className="price pc" />
        </div>
        <div className="vis">
          <Image className="photo" src="/welcome/kv-benefit.webp" alt={PHOTO_ALT} width={1200} height={896} sizes="(max-width: 900px) 100vw, 600px" priority />
          <span className="cap">写真はイメージです</span>
          <InquiryCard />
        </div>
      </div>
    </section>
  );
}

const ANSWER: [string, 0 | 1 | 2 | 3][] = [
  ["1mmのステンレスだから、", 1],
  ["治具を自分で作って", 2],
  ["、", 0],
  ["少しずつ点で付けて冷ます", 3],
  ["。時間はかかるけどね", 0],
];
const ANSWER_LEN = ANSWER.reduce((a, [t]) => a + t.length, 0);

function TypedAnswer({ n }: { n: number }) {
  let left = n;
  const out: React.ReactNode[] = [];
  for (const [i, [t, c]] of ANSWER.entries()) {
    const s = t.slice(0, Math.max(0, left));
    left -= t.length;
    if (!s) break;
    out.push(c ? <span key={i} className={`hl${c}`}>{s}</span> : <span key={i}>{s}</span>);
  }
  return <>{out}</>;
}

/** 相談が届く → きっかけの記事 → 記事のもとになった社長の答え → AIOのチェック、を順に見せる */
function InquiryCard() {
  const still = usePrefersStill();
  const [step, setStep] = useState(5);
  const [typed, setTyped] = useState(ANSWER_LEN);
  const [ticks, setTicks] = useState(CHECKS);

  useEffect(() => {
    if (still) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, f: () => void) => timers.push(setTimeout(() => alive && f(), ms));
    const run = () => {
      let t = 0;
      at(t, () => {
        setStep(0);
        setTyped(0);
        setTicks(0);
      });
      at((t += 400), () => setStep(1)); // 相談
      at((t += 1600), () => setStep(2)); // 矢印
      at((t += 1100), () => setStep(3)); // 記事
      at((t += 800), () => setStep(4)); // 質問と答え
      t += 700;
      for (let i = 1; i <= ANSWER_LEN; i++) at((t += 45), () => setTyped(i));
      at((t += 300), () => setStep(5)); // チェック
      for (let i = 1; i <= CHECKS; i++) at((t += 90), () => setTicks(i));
      at((t += 5500), run);
    };
    run();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [still]);

  const show = (n: number) => `fade ${step >= n ? "show" : ""}`;
  return (
    <div className="conv" aria-label="相談が届く場面と、そのもとになる記事と会話の見本">
      <div className="conv-h">
        <span>目指す活用のイメージ</span>
        <span>架空の金属加工会社</span>
      </div>
      <div className={`inq ${show(1)}`}>
        <span className="inq-h">
          <i />
          ホームページから相談が届きました
        </span>
        <p>
          薄い板の溶接で、ゆがみを抑える工夫の記事を読みました。<b>20個の試作</b>、ご相談できますか？
        </p>
      </div>
      <div className="arrow">
        <span>きっかけは、この記事</span>
        <span className="bar">
          <i style={{ width: step >= 2 ? "100%" : 0 }} />
        </span>
      </div>
      <div className={`art ${show(3)}`}>
        <h3>厚さ1mmのステンレスで、溶接のゆがみを抑える工夫</h3>
        <div className="chips">
          <span className="chip hl1">材質</span>
          <span className="chip hl2">工夫</span>
          <span className="chip hl3">進め方</span>
        </div>
      </div>
      <div className="talk sm">
        <small className="talk-h">記事のもとは、社長のこの答え</small>
        <div className={`q ${show(4)}`}>
          <Image src="/guide/shiori-ask.webp" alt="案内役のしおり" width={76} height={76} />
          <div className="bub maru">曲がらないように、どんな工夫を？</div>
        </div>
        <div className={`a ${show(4)}`}>
          <span className="who">社長</span>
          <TypedAnswer n={typed} />
        </div>
      </div>
      <div className="chk">
        <span>{ticks >= CHECKS ? `伝わりやすさの確認 ${CHECKS}項目` : "伝わりやすさを確認中"}</span>
        <span className="ticks" aria-hidden>
          {Array.from({ length: CHECKS }, (_, i) => (
            <i key={i} className={i < ticks ? "on" : ""} />
          ))}
        </span>
        <span style={{ color: "var(--mute)", fontWeight: 500, whiteSpace: "nowrap", flex: "none" }}>
          {ticks}/{CHECKS}
        </span>
      </div>
      <p className="cnote">目指す出会いのイメージです。AIでの紹介や相談の数を約束するものではありません。</p>
    </div>
  );
}

/** 料金のひとこと。PCは見出しの下、スマホは見本のカードの下に出す（隠さない） */
function PriceLine({ className }: { className: string }) {
  return (
    <div className={className}>
      <span>
        <b>月額50,000円</b>（税抜・税込55,000円）・記事は{ARTICLES_PER_MONTH_LABEL}
      </span>
      <span>{isSignupOpen() ? "7日間の無料お試しから始められます" : "有料版は新規受付の準備中。上の体験と点検は、いまも無料で使えます"}</span>
    </div>
  );
}

/* ---------------- P：いま起きていること ---------------- */

const INDUSTRIES = [
  { n: "板金・溶接", l: ["厚さ1mmのステンレス、ゆがみを抑える治具", "1個から50個まで", "図面がなくても、現物から相談"] },
  { n: "切削加工", l: ["アルミの薄い部品を、びびらせずに削る工夫", "試作1個から量産300個まで", "±0.01mmを、どう測って確かめるか"] },
  { n: "樹脂成形", l: ["金型の前に、3Dプリンタで形を確かめる", "100個からの小ロット成形", "材料を変えたいときの相談のしかた"] },
];

function Problem() {
  const [ind, setInd] = useState(0);
  return (
    <section className="s white" id="problem">
      <Reveal>
        <Kick letter="P" text="いま起きていること" />
        <h2>
          腕はいいのに、ホームページは「設備一覧」だけ。
          <br />
          そのあいだに、発注先の探し方が変わり始めています。
        </h2>
        <p className="sub">「うちの強みは、言葉にしにくい」。でも、検索だけでなくAIに頼み先を相談する人も出てきました。AIも、記事を読む人も、ホームページに「書いてあること」を手がかりにします。AIに見つけてもらい、選ばれるための取り組みを「AIO（エーアイオー）」といいます。</p>
        <div className="chat" aria-label="AIに相談している画面のイメージ">
          <small>AIに相談している画面（イメージ）</small>
          <div className="u">薄いステンレスの溶接を、20個くらいで頼める会社はある？</div>
          <div className="ai">
            <span className="ic">AI</span>
            <p>
              ホームページで、<mark>厚さ1mmのステンレスを溶接したときの工夫</mark>や、<mark>何個から受けているか</mark>を紹介している会社として、〇〇製作所があります。
            </p>
          </div>
          <small>紹介するかはAIが、頼むかは読んだ人が決めます。紹介されることは約束できません。</small>
        </div>
        <div className="tabs" role="tablist" aria-label="業種を選ぶ">
          {INDUSTRIES.map((d, i) => (
            <button key={d.n} type="button" className="tab" role="tab" aria-selected={ind === i} onClick={() => setInd(i)}>
              {d.n}
            </button>
          ))}
        </div>
        <div className="vs">
          <div className="card bad">
            <h3>設備や条件（ホームページによくある内容）</h3>
            <div className="tags">
              <span>高精度</span>
              <span>短納期</span>
              <span>多品種・小ロット</span>
              <span>最新設備</span>
            </div>
            <div className="voice">設備や対応できる条件がわかる</div>
          </div>
          <div className="mid" aria-hidden>
            <svg viewBox="0 0 40 40">
              <path d="M20 8v24M8 20h24" fill="none" stroke="#1e4f7c" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>
          <div className="card good">
            <h3>仕事の工夫も書き添えた記事（見本）</h3>
            <ul>
              {INDUSTRIES[ind].l.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <div className="voice">加工の工夫や、相談できる内容もわかる</div>
          </div>
        </div>
        <p className="note" style={{ marginTop: 10 }}>伝える情報の例です。どちらかの優劣を示すものではなく、設備の紹介も大切です。</p>
      </Reveal>
    </section>
  );
}

/* ---------------- A：わかります ---------------- */

function Affinity() {
  return (
    <section className="s" id="affinity">
      <Reveal>
        <Kick letter="A" text="わかります" />
        <h2>
          とはいえ、現場に出ながら記事を書くのは、
          <br />
          無理があって当然です。
        </h2>
        <div className="aru">
          <div className="a1">
            何を書けばいいか、わからない<small>当たり前にしている工夫ほど、言葉にしにくい</small>
          </div>
          <div className="a2">
            書く時間が、とれない<small>昼は現場、夜は見積もり</small>
          </div>
          <div className="a3">
            パソコンの前で、手が止まる<small>開いたまま、何年もそのまま</small>
          </div>
        </div>
        <div className="shisay">
          <Image src="/guide/shiori-point.webp" alt="案内役のしおり" width={172} height={172} />
          <div className="bub maru">だから、私が聞きます。答えてくれるだけで大丈夫です。</div>
        </div>
        <p className="sub">
          聞くのは、画面の中のAIの案内役です。聞き方のもとは、運営会社が2011年から中小企業のホームページづくりで重ねてきた聞き取りの型です。{" "}
          <Link href="/about" style={{ textDecoration: "underline" }}>
            運営会社について
          </Link>
        </p>
        <div className="midcta">
          <Link className="btn big" href={TRY_HREF}>
            <span className="nw">1問答えて、</span>
            <span className="nw">自社の記事の書き出しを見る →</span>
          </Link>
          <span className="micro">登録なし・無料</span>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------------- S：解決のしかた ---------------- */

const TAGS = "切削,板金,溶接,樹脂成形,金型,プレス,鋳造,鍛造,表面処理,研磨,熱処理,治具,試作,小ロット,図面なし,短納期,精密測定,組立,塗装,めっき,ばね,ねじ,ゴム成形,3Dプリンタ".split(",");

function CountUp({ to, suffix, run }: { to: number; suffix: string; run: boolean }) {
  const still = usePrefersStill();
  const [n, setN] = useState(to);
  useEffect(() => {
    if (!run || still) return;
    let raf = 0;
    const t0 = performance.now();
    const f = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setN(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [run, still, to]);
  return (
    <b>
      {n.toLocaleString()}
      {suffix}
    </b>
  );
}

function Solution({ total, industries, asOf, onCheck }: { total: number; industries: number; asOf: string; onCheck: () => void }) {
  const [cmpRef, cmpIn] = useInView<HTMLDivElement>(0.2);
  const [statRef, statIn] = useInView<HTMLDivElement>(0.3);
  return (
    <section className="s white" id="how">
      <Reveal>
        <Kick letter="S" text="解決のしかた" />
        <h2>
          だから「書く」のをやめました。
          <br />
          答える。確かめる。自社サイトへ。
        </h2>
        <div className="steps">
          <div className="step">
            <div className="ill" aria-hidden>
              <div className="wave">
                {Array.from({ length: 7 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
            </div>
            <span className="role">社長・担当者</span>
            <h3>質問に答える</h3>
            <p>文字でも声でも、写真1枚からでも。なぜ聞くのかを添えて1問ずつ。</p>
          </div>
          <div className="step">
            <div className="ill" aria-hidden>
              <div className="grid13">
                {Array.from({ length: CHECKS }, (_, i) => (
                  <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
            <span className="role ai">AI</span>
            <h3>記事にまとめる</h3>
            <p>答えから下書きし、AIや発注を考える人に伝わりやすいよう、{CHECKS}項目で記事を確かめます。足りない所は聞き返します。</p>
          </div>
          <div className="step">
            <div className="ill" aria-hidden>
              <div className="site">
                <div className="tb">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="bd">
                  <i className="new" />
                  <i />
                  <i style={{ width: "70%" }} />
                  <i />
                </div>
              </div>
            </div>
            <span className="role">社長・担当者</span>
            <h3>確かめて、載せる</h3>
            <p>読んで直したら、文章を写して自社のホームページに貼ります。貼り方は画面で1つずつ案内します（ブログやお知らせの更新と同じ手順です）。</p>
          </div>
        </div>

        <div className="sub2" id="diff">
          <h3>聞くところから、毎月の記事まで一続き。</h3>
          <p className="sub">えらばれ帳は、AIでの出方を確かめることに加えて、社長の仕事の話を聞き、毎月の記事にするところまでを一続きで扱います。</p>
          <div className={`cmp ${cmpIn ? "in" : ""}`} ref={cmpRef}>
            <div className="cols">
              <span />
              <span className="hd">仕事の話を聞く</span>
              <span className="hd">記事にする</span>
              <span className="hd">AIOの視点で点検</span>
              <span className="hd">出方を確かめ、強みをためる</span>
            </div>
            <div className="cols r1" style={{ marginTop: 10 }}>
              <span className="nm">計測を中心に行う場合（工程の例）</span>
              <span className="cell" data-l="仕事の話を聞く">
                記事づくりは別に用意
              </span>
              <span className="cell" data-l="記事にする">
                自社で用意
              </span>
              <span className="cell" data-l="点検">
                改善の手がかり
              </span>
              <span className="cell strong" data-l="出方">
                多くのAIを広くはかる
              </span>
            </div>
            <div className="cols r2">
              <span className="nm">AIOえらばれ帳</span>
              <span className="cell">
                案内役が一問一答<span>製造業データベースが質問を支える</span>
              </span>
              <span className="cell">
                答えから下書き<span>その会社だけの経験・数字</span>
              </span>
              <span className="cell">
                {CHECKS}項目の確認<span>伝わりやすさと直すヒント</span>
              </span>
              <span className="cell">
                月{MONTHLY_MENTION_CHECKS}回の確認<span>強みの帳面にたまる</span>
              </span>
              <i className="pipe" />
            </div>
            <p className="honest">対策の中心となる工程のちがいを示す図です。個別のサービスの優劣を示すものではありません。多くのAIでの出方を毎日はかる専門のツールではありません。</p>
          </div>
        </div>

        <div className="sub2" id="proof">
          <h3>製造業の「何を聞くか」が、そろっている。</h3>
          <div className="stats" ref={statRef}>
            <div className="stat">
              <CountUp to={total} suffix="件" run={statIn} />
              <span>質問づくりのもとになる、AIOえらばれ帳独自の製造業データベース（項目数）</span>
            </div>
            <div className="stat">
              <CountUp to={industries} suffix="業種" run={statIn} />
              <span>の悩み・発注する人の疑問と決め手</span>
            </div>
            <div className="stat">
              <b>毎週</b>
              <span>新しい事例を足して更新</span>
            </div>
            <div className="stat">
              <b>2011年</b>
              <span>から重ねてきた聞き取りの型</span>
            </div>
          </div>
          <p className="note">件数は{asOf}時点。製造業の悩み・発注する人の疑問と決め手・事例などを、AIOえらばれ帳が業種ごとに仕分けて質問づくりに使っているものです。</p>
          <div className="marq" aria-hidden>
            <div>
              {[...TAGS, ...TAGS].map((t, i) => (
                <span key={i}>{t}</span>
              ))}
            </div>
          </div>
          <div className="chain">
            <div className="lk">
              <small>データベースの例</small>
              <p>発注する人は「精度はどのくらい？」を図面を送る前に知りたい</p>
            </div>
            <Arrow />
            <div className="lk">
              <small>案内役の質問</small>
              <p className="maru">ふだん、どのくらいの精度で測っていますか？</p>
            </div>
            <Arrow />
            <div className="lk">
              <small>記事の一文（見本）</small>
              <p>ふだんは±0.02mmを目安に、三次元測定機で確かめています。</p>
            </div>
          </div>
          <div className="badges">
            <span>数字は社長の答えから</span>
            <span>公開前に社長が確かめる</span>
            <span>できない条件も書く</span>
            <span>専門の言葉にひとこと説明</span>
            <span>「すごい」より、何ができるか</span>
          </div>
        </div>

        <div className="sub2" id="book">
          <h3>続けるほど、会社の強みが次の記事へ。</h3>
          <div className="cyc">
            <CycleSvg />
            <div>
              <p style={{ fontSize: 18, fontWeight: 700 }}>確かめた答えは「強みの帳面」にたまり、次の質問と記事に毎回使われます。</p>
              <p className="sub">月を重ねるほど、「この仕事なら、ここ」を伝える言葉と数字が、記事にそろっていきます。</p>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
                {["shiori", "gen", "koyuki"].map((n) => (
                  <Image key={n} src={`/guide/${n}-face.webp`} alt="" width={44} height={44} style={{ borderRadius: "50%" }} />
                ))}
                <span style={{ fontWeight: 700, fontSize: 14 }}>案内役は3タイプから。手が止まると、声をかけます</span>
              </div>
            </div>
          </div>
        </div>
        <div className="midcta">
          <Link className="btn big" href={TRY_HREF}>
            <span className="nw">1問答えて、</span>
            <span className="nw">自社の記事の書き出しを見る →</span>
          </Link>
          <a className="micro" href="#try" onClick={onCheck} style={{ textDecoration: "underline", fontWeight: 700 }}>
            ホームページの無料点検はこちら ↓
          </a>
        </div>
      </Reveal>
    </section>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 28 28" aria-hidden>
      <path d="M4 14h18M15 7l7 7-7 7" fill="none" stroke="#1e4f7c" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CycleSvg() {
  const pill = (x: number, y: number, w: number, label: string) => (
    <g key={label}>
      <rect x={x} y={y} width={w} height={56} rx={28} fill="#fff" stroke="#1e4f7c" strokeWidth={2} />
      <text x={x + w / 2} y={y + 35} fontSize={17} fill="#1f2a33">
        {label}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 440 440" role="img" aria-label="答える、記事になる、確かめる、載せる、強みの帳面にたまる、の循環">
      <circle cx={220} cy={220} r={170} fill="none" stroke="#1e4f7c" strokeWidth={3} strokeDasharray="6 8" />
      <circle className="orb" r={9} fill="#e9b53b" />
      <g fontFamily="var(--font-kaku), sans-serif" fontWeight={900} textAnchor="middle">
        {pill(160, 22, 120, "答える")}
        {pill(330, 192, 104, "記事に")}
        {pill(152, 362, 136, "確かめる")}
        {pill(6, 192, 104, "載せる")}
        <rect x={135} y={170} width={170} height={100} rx={10} fill="#1e4f7c" />
        <rect x={150} y={170} width={6} height={100} fill="#173e62" />
        <rect x={278} y={250} width={10} height={34} fill="#e9b53b" />
        <text x={228} y={214} fontSize={19} fill="#f7f4ec">
          強みの帳面
        </text>
        <text x={228} y={242} fontSize={12.5} fontWeight={500} fill="#f7f4ec">
          得意・決め手・数字
        </text>
      </g>
    </svg>
  );
}

/* ---------------- O：ご提案（料金と、無料の道具2つ） ---------------- */

function Offer({ tool, setTool, tryRef }: { tool: Tool; setTool: (t: Tool) => void; tryRef: React.RefObject<HTMLDivElement | null> }) {
  const open = isSignupOpen();
  return (
    <section className="s" id="price">
      <Reveal>
        <Kick letter="O" text="ご提案" />
        <h2>
          月額50,000円（税抜・税込55,000円）で、毎月の記事づくりを。
          <br />
          いまは2つの道具を、登録なし・無料で。
        </h2>
        <div id="try" ref={tryRef}>
          <div className="tabs" role="tablist" aria-label="無料の道具" style={{ marginTop: 28 }}>
            <button type="button" className="tab" role="tab" aria-selected={tool === "write"} aria-controls="p-write" onClick={() => setTool("write")}>
              無料の道具1：記事の書き出し（体験ページへ）
            </button>
            <button type="button" className="tab" role="tab" aria-selected={tool === "check"} aria-controls="p-check" onClick={() => setTool("check")}>
              無料の道具2：ホームページの点検
            </button>
          </div>
          <div className="panel" id="p-write" role="tabpanel" hidden={tool !== "write"}>
            <WriteTool />
          </div>
          <div className="panel" id="p-check" role="tabpanel" hidden={tool !== "check"}>
            <CheckTool />
          </div>
        </div>
        <div className="pr" style={{ marginTop: 48 }}>
          <div className="pcard">
            <div className="yen">
              50,000<small>円／月（税抜）</small>
            </div>
            <p style={{ fontWeight: 700 }}>税込55,000円。記事は{ARTICLES_PER_MONTH_LABEL}、この月額の中で作れます（月10本までは、本数による追加料金なし）</p>
            <ul className="inc">
              <li>記事づくりと、伝わりやすさの確認（{CHECKS}項目）</li>
              <li>強みの帳面</li>
              <li>ホームページの点検</li>
              <li>
                AIでの出方の確認（月{MONTHLY_MENTION_CHECKS}回）<small style={{ display: "block", fontWeight: 500 }}>月{MONTHLY_MENTION_CHECKS}回、決めた質問でAIに自社が紹介されるかを確かめ、画面でお知らせ</small>
              </li>
              <li>載せ方の案内</li>
              <li>毎月のお知らせ</li>
            </ul>
            <p className="note">対面の聞き取り、ホームページの技術的な直し、自動での掲載、外のサイトへの掲載づくりは含みません。</p>
            <p className="note">
              <Link href="/tokushoho" style={{ textDecoration: "underline" }}>
                特定商取引法にもとづく表記
              </Link>
            </p>
          </div>
          <div className="wait">
            {open ? (
              <>
                <h3>7日間、無料でためせます</h3>
                <p>申し込みのときにカードを登録します。お試しのあいだに解約すれば、料金はかかりません。</p>
                <Link href={SIGNUP_HREF} className="btn big" style={{ marginTop: 16, width: "100%" }}>
                  申し込む（7日間無料）
                </Link>
              </>
            ) : (
              <>
                <h3>新規受付は、準備中です</h3>
                <p>新規のお申し込みは準備中です。始まるときに、メールでお知らせします。この登録で有料の契約は始まりません。</p>
                <div id="notify" className="wl" style={{ marginTop: 16 }}>
                  <WaitlistForm source="price" dark />
                </div>
              </>
            )}
            <div className="terms">
              <span>{open ? "有料版のはじめに" : "受付開始後の有料版"}：7日間の無料お試し（カード登録が必要）。いまの無料体験・点検には、カード登録はいりません</span>
              <span>お試しが終わった日に初回の月額（税込55,000円）を請求し、毎月自動で更新します</span>
              <span>解約：マイページからいつでも。お試しの終わりまでに解約すれば0円</span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** 無料の道具1：記事の書き出し。本物は /try?mode=quick（AIが書く）。ここではできあがりの見本を見せて送り出す */
function WriteTool() {
  return (
    <>
      <div className="tool1">
        <h3 style={{ fontSize: 22 }}>1分で、自社の記事の書き出しを。</h3>
        <ol>
          <li>会社名・地域・仕事の種類を入れる</li>
          <li>案内役の質問に1つ答える（声でも）</li>
          <li>AIが、記事の書き出しをその場で書く</li>
        </ol>
        <Link className="btn big" href={TRY_HREF}>
          1問答えて、書き出しを見る →
        </Link>
        <p className="note">登録なし・無料。メールアドレスも電話番号もいりません。入れた内容は保存しません。</p>
      </div>
      <div className="out">
        <div className="ex">
          <small>できあがりの見本（架空の会社）</small>
          <h3>図面がない部品も、現物から1個だけ作り直せます</h3>
          <p>愛知県で板金・溶接を手がける山田製作所では、「図面がない古い部品を、現物を測って1個だけ作り直した」という仕事を受けました。図面が残っていない部品でも、現物を測って寸法を起こせば、1個から作り直せます。</p>
        </div>
      </div>
    </>
  );
}

/** 無料の道具2：ホームページがAIに読める設定かの点検（AIなし・記録なし）。結果の下で受付開始の案内メール */
function CheckTool() {
  const [url, setUrl] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiReadableResult | null>(null);
  const [shown, setShown] = useState(0);
  const [copied, setCopied] = useState(false);
  const still = usePrefersStill();

  const searchBots = result?.bots.filter((b) => b.role === "search") ?? [];
  const rows = result
    ? [
        ...searchBots.map((b) => ({ k: b.label, v: b.allowed ? "止める設定は見つかりません" : "止める設定あり", ok: b.allowed })),
        { k: "検索から隠す設定（noindex）", v: result.noindex ? "付いています" : "なし", ok: !result.noindex },
        { k: "ページの一覧（sitemap.xml・AIや検索の目次）", v: result.sitemap ? "あります" : "見つかりません", ok: result.sitemap },
      ]
    : [];

  useEffect(() => {
    if (!result) return;
    if (still) {
      const t = setTimeout(() => setShown(99), 0);
      return () => clearTimeout(t);
    }
    const timers = Array.from({ length: 10 }, (_, i) => setTimeout(() => setShown(i + 1), 260 * (i + 1)));
    return () => timers.forEach(clearTimeout);
  }, [result, still]);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return setError("ホームページのURLを入れてください（例：https://www.example.co.jp）");
    setBusy(true);
    setError(null);
    setResult(null);
    setShown(0);
    setCopied(false);
    try {
      const res = await fetch("/api/site-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ siteUrl: url, website }) });
      const data = (await res.json().catch(() => null)) as { result?: AiReadableResult; message?: string } | null;
      if (res.ok && data?.result) setResult(data.result);
      else setError(data?.message ?? "調べられませんでした。少し待ってからもう一度お試しください");
    } catch {
      setError("調べられませんでした。少し待ってからもう一度お試しください");
    }
    setBusy(false);
  }

  const request = result ? requestToWebCompany(result) : null;
  return (
    <>
      <form onSubmit={check} noValidate>
        <div className="fld">
          <label htmlFor="c-url">ホームページのURL</label>
          <p className="note" style={{ margin: "0 0 6px" }}>会社名で検索して出てきたアドレスを、そのまま貼り付けても大丈夫です。</p>
          <input id="c-url" type="url" inputMode="url" autoComplete="url" placeholder="例）https://www.yamada-seisakusho.co.jp" value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "調べています…" : "点検する →"}
        </button>
        <p className="note">AIの検索用ロボットを止めていないか、検索に出さない設定がないか、サイトの地図があるかを数秒で調べます。AIは使わず、入れたURLも結果も保存しません。AIに読まれたか・紹介されるかを調べるものではありません。</p>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
      </form>
      <div className="out" aria-live="polite">
        {!result ? (
          <div className="ph">
            <Image src="/guide/shiori-point.webp" alt="" width={140} height={140} style={{ width: 70, height: "auto" }} />
            <span>{busy ? "しおりが、ホームページを見ています…" : "URLを入れると、ここに結果が出ます"}</span>
          </div>
        ) : (
          <div data-testid="public-check-result">
            <small style={{ color: "var(--mute)" }}>点検の結果（{new URL(result.url).hostname}）</small>
            {result.isSample && <p className="sample">見本（試作の環境なので、実際のサイトは開いていません）</p>}
            {result.pageOk && (
              <ul className="checks">
                {rows.map((r, i) => (
                  <li key={r.k} className={`${i < shown ? "on" : ""} ${r.ok ? "" : "bad-row"}`}>
                    <span>{r.k}</span>
                    <span className={r.ok ? "ok" : "warn"}>{r.v}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="note">設定の確かめ結果です。実際にAIに読まれたか・紹介されるかを約束するものではありません。</p>
            <div className="adv">
              {readableAdvice(result).map((a) => (
                <p key={a.text} className={a.tone}>
                  {a.text}
                </p>
              ))}
            </div>
            {request && (
              <details className="reqbox" open={false}>
                <summary>ホームページを作った会社に送る文を見る</summary>
                <p className="note">英語の部分は、意味がわからなくて大丈夫です。そのまま写して、メールで送れます。</p>
                <pre className="req">{request}</pre>
                <button type="button" className="ghost" style={{ marginTop: 8, fontSize: 14 }} onClick={() => navigator.clipboard.writeText(request).then(() => setCopied(true), () => setCopied(false))}>
                  {copied ? "写しました" : "この文を写す"}
                </button>
              </details>
            )}
            <div className="lead-box">
              <p>設定を確かめたら、次は会社の加工内容や対応できる条件を、記事にしていくことが大切です。まずは1問、記事の書き出しを試してみませんか？</p>
              <div className="wl">
                {isSignupOpen() ? (
                  <Link className="btn" href={SIGNUP_HREF}>
                    7日間の無料お試しを始める
                  </Link>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    <Link className="btn" href={TRY_HREF}>
                      次は、御社の記事の書き出しを試す →
                    </Link>
                    <a className="ghost" href="#notify">
                      受付開始の案内を受け取る ↓
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ---------------- N：向いている会社・よくある質問 ---------------- */

function Narrow() {
  return (
    <section className="s white" id="fit">
      <Reveal>
        <Kick letter="N" text="向いている会社" />
        <h2>自社の本当の仕事を、正しく伝えたい社長のために。</h2>
        <div className="fit">
          <div>
            <h3>向いています</h3>
            <ul>
              <li>製造業の一人親方〜30人の会社</li>
              <li>文章は苦手でも、仕事の話ならできる</li>
              <li>できあがった記事を、自分の目で確かめられる</li>
              <li>受けたい仕事を、はっきりさせていきたい</li>
            </ul>
          </div>
          <div className="no">
            <h3>向いていません</h3>
            <ul>
              <li>確かめずに、記事を自動で載せたい</li>
              <li>AIに紹介されることや、問い合わせの数を約束してほしい</li>
              <li>経験していない実績を、書いてほしい</li>
            </ul>
          </div>
        </div>
        <div id="faq" style={{ marginTop: 56 }} className="faqw">
          <h3 style={{ fontSize: 24 }}>よくある質問</h3>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd() }} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd()).replace(/</g, "\\u003c") }} />
        </div>
      </Reveal>
    </section>
  );
}

/** AIOの読みもの（最後の呼びかけのあと、下の案内の前） */
function ColumnList({ columns }: { columns: Column[] }) {
  if (!columns.length) return null;
  return (
    <section className="s">
      <div className="wrap">
          <div className="colw">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
              <h3 style={{ fontSize: 20 }}>AIOの読みもの</h3>
              <Link href="/column" style={{ fontSize: 14, fontWeight: 700, color: "var(--ai)", textDecoration: "underline" }}>
                すべて見る
              </Link>
            </div>
            <ul>
              {columns.map((c) => (
                <li key={c.slug}>
                  <Link href={`/column/${c.slug}`}>
                    <b>{c.title}</b>
                    <span>{c.lead}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
      </div>
    </section>
  );
}

function faqJsonLd() {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }).replace(/</g, "\\u003c");
}

/* ---------------- A：まずは1問 ---------------- */

function FinalCall({ onCheck }: { onCheck: () => void }) {
  return (
    <section className="final">
      <div className="wrap">
        <Image src="/guide/shiori-point.webp" alt="案内役のしおり" width={300} height={300} />
        <div>
          <Kick letter="A" text="まずは1問" light />
          <br />
          <span className="say maru" style={{ marginTop: 10 }}>
            うまく話せなくても大丈夫。最近の工夫を、ひとつだけ。
          </span>
          <h2>
            あなたの仕事なら、
            <br />
            どんな記事になるか。
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 22 }}>
            <Link className="btn big" href={TRY_HREF}>
              <span className="nw">1問答えて、</span>
              <span className="nw">自社の記事の書き出しを見る →</span>
            </Link>
            <a className="ghost" href="#try" onClick={onCheck}>
              ホームページを無料で点検 ↑
            </a>
          </div>
          <p style={{ marginTop: 14, fontSize: 14, opacity: 0.85 }}>登録なし・無料。メールアドレスも電話番号もいりません。</p>
          <p style={{ marginTop: 22, fontWeight: 700 }}>{BRAND_LINE}</p>
        </div>
      </div>
    </section>
  );
}
