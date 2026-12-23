"use client";

// 入口のページ（サービスのご紹介）。ログインしていない人が最初に見る。広告から来た人もここに着く。
// 2026-12-19 田村さん「国内の広告×LPのように、使ってみたくなるを最優先。文字を減らして図解・フロー・アニメで。競合にまだ無い所を押す。LPO」
// → GPT・Gemini・Claude で4回話し合い（/mnt/project-files/lp-2026-12-19/proposal.md）、田村さんの指示で神田昌典さんの新PASONAの順にした。
//   P（いま起きていること）→ A（わかります）→ S（解決のしかた）→ O（ご提案）→ N（向いている会社）→ A（まずは1問）
// - ファーストビューは悩みでなく得の場面から（田村さん「暗い。ベネフィットだよ。ドリルが欲しいんじゃない」）。
//   成果の場面は見せてよいが、必ず「目指す姿・イメージ。紹介や相談の数は約束しない」を添える（docs/DECISIONS.md 2026-12-19）
// - 入口は2つ：登録なしの「記事の書き出し」（/try?mode=quick）と、登録なしの「ホームページの点検」（AIなし・記録なし）。結果の下で受付開始の案内メール
// - 他社名・価格・「勝る」「日本初」は出さない。比べるのは工程のちがいだけで、優劣ではないと書く
// - 料金と条件は隠さない（src/lib/about.ts と同じ）。紙面の書き方は welcome.css
// - 2026-12-19 夜3 田村さん「写真は笑顔の打ち合わせのほうがまし。AIっぽくなく」「デザインはガラッと変えてよい。本気で」
//   → 写真を全面に敷く雑誌のような紙面に作り直した（docs/DECISIONS.md 2026-12-19「入口ページを写真主役の紙面に」）

import "./welcome.css";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { serviceJsonLd } from "@/lib/about";
import { SiteFooter, SiteHeader, useStartLink } from "@/components/site";
import { useInView } from "@/components/landing";
import { FAQ } from "@/lib/faq";
import { SIGNUP_HREF, TRY_HREF, isSignupOpen } from "@/lib/signup";
import { WaitlistForm } from "@/components/WaitlistForm";
import { AIO_CHECK_LIST } from "@/lib/aioCheck";
import { ARTICLES_PER_MONTH_LABEL } from "@/lib/articleQuota";
import { MONTHLY_MENTION_CHECKS } from "@/lib/growth/mentionQuestions";
import { type AiReadableResult, readableAdvice, requestToWebCompany } from "@/lib/growth/aiReadable";
import type { MfgShowcase } from "@/lib/manufacturing";

const CHECKS = AIO_CHECK_LIST.length;

type Tool = "write" | "check";

export function Welcome({ makers, asOf }: { makers: MfgShowcase; asOf: string }) {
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
      <SiteHeader shiryoFrom="welcome-header" />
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
        </div>
        <div className={`dock ${dockHidden ? "hide" : ""}`}>
          <Link className="btn2 sm" href={shiryoHref("dock")}>
            資料（無料）<small>メールでお届け</small>
          </Link>
          <Link className="btn" href={TRY_HREF}>
            <span className="nw">1問答えて、</span>
            <span className="nw">記事の書き出しを見る</span>
          </Link>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}

/** 資料請求（/shiryo）へ。どこから来たかを数えるため from を付ける。2026-12-23 田村さん「資料請求もあってよい」 */
function shiryoHref(place: string) {
  return `/shiryo?from=welcome-${place}`;
}

/** 2つ目のボタン：資料をもらう（白地に青い枠。押せる物なので青） */
function ShiryoBtn({ place, light = false }: { place: string; light?: boolean }) {
  return (
    <Link className={`btn2 ${light ? "light" : ""}`} href={shiryoHref(place)}>
      <span className="b2-main">
        <span className="nw">資料をもらう</span>
        <span className="nw">（無料）</span>
      </span>
      <small>メールでお届け</small>
    </Link>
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

function Eyebrow({ n, text, light = false }: { n: string; text: string; light?: boolean }) {
  return (
    <p className={`eb ${light ? "light" : ""}`}>
      <span className="n">{n}</span>
      {text}
    </p>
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

/* ---------------- ファーストビュー（使うとどうなるかを、1枚の図で） ---------------- */
// 2026-12-19 夜4 田村さん「写実的な写真をつかいすぎてAIっぽい。図解やインフォグラフィックで、使うとどうなる？がいっぱつでわかるように」
// → 写真をやめ、右に「答える → 記事になる → 見つけてもらう → 相談が届く」の流れを、具体的な見本つきで並べる

function Hero({ heroRef, onCheck, signedIn, href }: { heroRef: React.RefObject<HTMLElement | null>; onCheck: () => void; signedIn: boolean; href: string }) {
  // 2026-12-20 田村さん「ファーストビューにインパクトがほしい。こんなふうになったら最高じゃないですか？くらいのメッセージ性を」
  // → 最初の画面は「目指す毎日」の一場面（社長が現場にいるあいだに、相談が届く）。使い方の図はすぐ下の段へ。成果は約束しないと必ず添える
  return (
    <>
      <section className="hero3" ref={heroRef}>
        <div className="wrap hero3-in">
          <div className="hero-tx">
            <div className="worry">
              <p className="tag-say">製造業の社長、こんなお悩み<span className="nw">ありませんか？</span></p>
              <ul>
                {HERO_WORRIES.map((w) => (
                  <li key={w} className="maru">「{w}」</li>
                ))}
              </ul>
            </div>
            <h1>
              <span className="nw">ホームページから、</span>
              <br />
              <span className="nw"><em className="hl">しっかり問い合わせ</em></span>
              <span className="nw">が入ったら、</span>
              <br />
              <span className="nw">最高ですよね。</span>
            </h1>
            <div className="fu-mini" aria-label="目指す毎日のイメージ：現場にいるあいだに相談が届く（架空の例）">
              <p className="fm-mail">
                <span className="ic" aria-hidden><IconMail /></span>
                <span>
                  <small>現場で作業中に・ホームページから相談</small>
                  記事を読みました。20個の試作、相談できますか？
                </span>
              </p>
              <p className="fm-say">
                <Image src="/guide/shiori-cheer.webp" alt="" width={239} height={400} />
                <span className="maru">こうなったら、最高じゃないですか？</span>
              </p>
              <small className="fm-note">目指す姿のイメージ（架空の例）。紹介や相談の数は約束しません。</small>
            </div>
            <p className="hero-sub">
              <span className="nw">記事の下書きづくりで社長がやるのは、</span>
              <span className="nw">案内役しおりの質問に答えて、</span>
              <span className="nw">確かめるだけ。</span>
            </p>
            <p className="hero-note">掲載は御社で。載せ方は手順でご案内します。</p>
            <ul className="chips" aria-label="安心のポイント">
              <li>体験は登録なし・無料</li>
              <li>声で答えてOK</li>
              <li>パソコンが苦手でも</li>
            </ul>
            <div className="ctas">
              <div className="pair">
                <Link className="btn big" href={TRY_HREF}>
                  <span className="nw">1問答えて、</span>
                  <span className="nw">記事の書き出しを見る</span>
                  <i className="arw" aria-hidden>→</i>
                </Link>
                <ShiryoBtn place="hero" />
              </div>
              <p className="try-note">無料体験（登録なし）では、自社の記事の書き出しを試せます。じっくり検討したい方は資料を。</p>
              <p className="sp-price">{isSignupOpen() ? "7日間の無料お試しあり。月額55,000円（税込）" : "体験は無料。有料版は月額55,000円（税込）・受付準備中"}</p>
              <a className="tlink" href="#try" onClick={onCheck}>
                ホームページの情報を、AIが読み取れる状態か無料点検
              </a>
              {signedIn && (
                <Link className="tlink" href={href}>
                  ログイン中です。続きから
                </Link>
              )}
            </div>
          </div>
          <FutureScene />
        </div>
      </section>
      <PriceLine className="pricebar" />
      <Ticker words={["書かなくていい。答えて、確かめるだけ。", "声で答えてOK", "登録なしで試せる", "製造業の「何を聞くか」がそろっている", "確かめて載せるのは御社"]} />
      <section className="s howto" id="flow">
        <div className="wrap">
          <h2 className="howto-h">
            <span className="nw">そのために、</span>
            <span className="nw">やることはこれだけ。</span>
          </h2>
          <HeroFlow />
        </div>
      </section>
    </>
  );
}

// 2026-12-20 田村さん「ホームページからしっかり問い合わせが入ったら最高ですよね。最近売上が減ってきた、価格転嫁しづらくて利益が減ってきた…など悩みをいくつか。PASONAで。読ませる文字は大きく」
const HERO_WORRIES = ["最近、売上が減ってきた", "価格転嫁しづらく、利益が減ってきた", "新しい取引先は、紹介頼み"];

const FUTURE_MAILS = [
  { t: "10:12", m: "記事を読みました。20個の試作、相談できますか？" },
  { t: "13:40", m: "図面がない部品も、見てもらえますか？" },
  { t: "16:05", m: "治具の工夫の記事、社内で回しました。一度お話を。" },
];

/** 目指す毎日の一場面：現場にいるあいだに、スマホに相談が届く（架空の例。約束しない） */
function FutureScene() {
  const still = usePrefersStill();
  const [n, setN] = useState(FUTURE_MAILS.length);
  useEffect(() => {
    if (still) return;
    const t0 = setTimeout(() => setN(0), 0);
    const ts = FUTURE_MAILS.map((_, i) => setTimeout(() => setN(i + 1), 700 + i * 900));
    return () => {
      clearTimeout(t0);
      ts.forEach(clearTimeout);
    };
  }, [still]);
  return (
    <figure className="future" aria-label="目指す毎日のイメージ：社長が現場にいるあいだに、ホームページの記事を読んだ発注する人から相談が届く（架空の例）">
      <p className="fu-place" aria-hidden>
        <span className="dot" />
        ある日の、社長のスマホ（現場で作業中）
      </p>
      <div className="phone" aria-hidden>
        <div className="ph-top">
          <b>新しい相談</b>
          <span>ホームページから</span>
        </div>
        <ul>
          {FUTURE_MAILS.map((f, i) => (
            <li key={f.t} className={i < n ? "on" : ""}>
              <span className="ic"><IconMail /></span>
              <span className="m">{f.m}</span>
              <time>{f.t}</time>
            </li>
          ))}
        </ul>
      </div>
      <p className="fu-say maru">
        こうなったら、
        <br />
        最高じゃないですか？
      </p>
      <div className="fu-shi">
        <Image className="cut" src="/guide/shiori-cheer.webp" alt="案内役のしおり" width={239} height={400} priority />
      </div>
      <figcaption>目指す姿のイメージです（架空の例）。<span className="nw">紹介や相談の数は約束しません。</span></figcaption>
    </figure>
  );
}

/** 使うとどうなるか：4つの場面を順に光らせる。4つ目は目指す姿のイメージ（約束しない） */
function HeroFlow() {
  const still = usePrefersStill();
  const [k, setK] = useState(3);
  useEffect(() => {
    if (still) return;
    const t0 = setTimeout(() => setK(0), 0);
    const id = setInterval(() => setK((v) => (v + 1) % 5), 1600);
    return () => {
      clearTimeout(t0);
      clearInterval(id);
    };
  }, [still]);
  const on = (i: number) => (k >= i || k === 4 ? "on" : "");
  return (
    <figure className="flow open" aria-label="使うとどうなるか。1 社長が質問に答える。2 AIが記事の下書きにし、御社が確かめて載せる。3 板厚や受けられる数が、探す人やAIに伝わる形で記事に載る。4 発注する人から相談が届く（目指す姿のイメージ）">
      <div className="flow-top">
        <Image className="cut" src="/guide/shiori-joy.webp" alt="案内役のしおり" width={173} height={400} priority />
        <div>
          <p className="flow-h">溶接の例で見ると</p>
          <p className="flow-say maru">私が聞くので、答えて確かめるだけで大丈夫です</p>
        </div>
      </div>
      <ol>
        <li className={on(0)}>
          <span className="fi" aria-hidden><IconMic /></span>
          <div>
            <b><span className="fn">1</span>答える</b>
            <div className="ex q">
              <span className="maru">薄い板の溶接、どう工夫していますか？</span>
              <span className="a">1mmのステンレスは、治具で押さえて少しずつ。試作は1個から20個まで。</span>
            </div>
          </div>
        </li>
        <li className={on(1)}>
          <span className="fi" aria-hidden><IconDoc /></span>
          <div>
            <b><span className="fn">2</span>記事になる</b>
            <div className="ex doc">
              <span className="dt">厚さ1mmのステンレスで、溶接のゆがみを抑える工夫</span>
              <span className="dl" /><span className="dl s" />
            </div>
            <small className="flow-note">AIが下書きし、御社が確かめて自社のホームページに掲載（載せ方は手順でご案内）</small>
          </div>
        </li>
        <li className={on(2)}>
          <span className="fi" aria-hidden><IconSearch /></span>
          <div>
            <b><span className="fn">3</span>探す人に伝わる形で載る</b>
            <div className="ex ai">
              <span className="u">薄い板の溶接、20個で頼める会社は？</span>
              <span className="r">記事に「板厚1mm・試作は1〜20個」と書いてあるので、探す人やAIに伝わる材料になります</span>
            </div>
            <small className="flow-note">検索やAIでの表示・紹介は保証しません</small>
          </div>
        </li>
        <li className={on(3)}>
          <span className="fi brass" aria-hidden><IconMail /></span>
          <div>
            <b><span className="fn">4</span>相談が届く<small className="aim">目指す姿</small></b>
            <div className="ex mail">
              <span>記事を読みました。20個の試作、ご相談できますか？</span>
            </div>
            <small className="flow-note">目指す姿のイメージ（架空の例）。紹介や相談の数は約束しません</small>
          </div>
        </li>
      </ol>
    </figure>
  );
}

function IconMic() {
  return (
    <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" /></svg>
  );
}
function IconDoc() {
  return (
    <svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 11h6M9 14.5h6M9 18h4" /></svg>
  );
}
function IconSearch() {
  return (
    <svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5.5 5.5M8 10.5h5" /></svg>
  );
}
function IconPerson() {
  return (
    <svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></svg>
  );
}
function IconMail() {
  return (
    <svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3.5 7l8.5 6.5L20.5 7" /></svg>
  );
}

/** 料金のひとこと。PCは見出しの下、スマホは見本のカードの下に出す（隠さない） */
function PriceLine({ className }: { className: string }) {
  return (
    <div className={className}>
      <div className="wrap">
      <span>
        <b>月額55,000円</b>（税込・税抜50,000円）・記事は{ARTICLES_PER_MONTH_LABEL}
      </span>
      <span>{isSignupOpen() ? "7日間の無料お試しから始められます" : "有料版は受付準備中（体験・点検は無料）"}</span>
      <span>点検は、AIの読み取りを止める設定がないかを確かめます</span>
      </div>
    </div>
  );
}

/* ---------------- P：いま起きていること ---------------- */
// 2026-12-20 田村さん「ababai.co.jp/business のメリハリ。ターゲットをすごく理解している感じ。写真は出せないけど、しおりで同じように見せられる」
// → 社長の本音を吹き出しで並べ（ターゲット理解）、言い切りの一文を枠で囲み、しおりの立ち絵が枠からはみ出す（写真の人の代わり）

/** 流れる帯（ababai の「YES!」の帯）。動きを止める設定では止まる */
function Ticker({ words, tone = "" }: { words: string[]; tone?: string }) {
  const line = words.map((w) => (
    <span key={w}>
      {w}
      <i aria-hidden>／</i>
    </span>
  ));
  return (
    <div className={`ticker ${tone}`} aria-label={words.join("。")}>
      <div className="tk-in" aria-hidden>
        <p>{line}</p>
        <p>{line}</p>
      </div>
    </div>
  );
}

const VOICES = [
  "ブログは、3回で止まった",
  "何を書けばいいか、わからない",
  "うちの仕事は普通。書くことがない",
  "AIO？ 正直よくわからない",
  "若い担当者がいない。頼める人もいない",
];

function Problem() {
  return (
    <section className="s white" id="problem">
      <Reveal>
        <Eyebrow n="01" text="いま起きていること" />
        <h2>
          <span className="nw">腕はいいのに、</span>
          <span className="nw">ホームページは</span>
          <span className="nw">「<em className="hl">設備一覧</em>」だけ。</span>
        </h2>
        <div className="voices">
          <p className="vh">こんな声、ありませんか？</p>
          <ul>
            {VOICES.map((v) => (
              <li key={v} className="maru">
                「{v}」
              </li>
            ))}
          </ul>
          <div className="v-shi">
            <Image className="cut" src="/guide/shiori-think.webp" alt="案内役のしおり" width={186} height={400} />
            <p className="maru">
              <small>案内役・しおり</small>
              ひとつでも当てはまったら、私が聞き役になります。
            </p>
          </div>
        </div>
        <div className="pgrid">
          <figure className="pph">
            <div className="pimg screen">
            <div className="scr-bar" aria-hidden><i /><i /><i /><span>AIに相談</span></div>
            <div className="chat" aria-label="AIに相談している画面のイメージ">
              <div className="u">薄いステンレスの溶接、20個で頼める会社は？</div>
              <div className="ai">
                <span className="ic">AI</span>
                <p>
                  <mark>1mmの溶接の工夫</mark>と<mark>何個から受けるか</mark>が書いてある、〇〇製作所があります。
                </p>
              </div>
            </div>
            </div>
            <figcaption>画面は目指す姿のイメージです。<span className="nw">AIからの紹介は約束できません。</span></figcaption>
          </figure>
          <div className="ptx">
            <p className="big maru">
              <span className="nw">発注する人は、</span>
              <span className="nw">AIにも相談する時代。</span>
            </p>
            <p className="one">
              AIに見つけてもらい、人に選んでもらう工夫が<span className="nw">「AIO（エーアイオー）」</span>です。
            </p>
          </div>
        </div>
        <div className="frame">
          <p>
            <span className="nw">ホームページは、</span>
            <span className="nw">設備のカタログではありません。</span>
            <br />
            <span className="nw">発注する人が</span>
            <span className="nw"><b className="fill">「ここに頼めるか」</b></span>
            <span className="nw">を判断する場所です。</span>
          </p>
          <Image className="cut" src="/guide/shiori-point.webp" alt="" width={230} height={400} />
        </div>
      </Reveal>
    </section>
  );
}

/* ---------------- A：わかります ---------------- */

function Affinity() {
  return (
    <>
    <section className="s split" id="affinity">
      <figure className="sph">
        <Image src="/welcome/kv-office.webp" alt="町工場の事務所の打ち合わせ机で、作業着の社長が削った部品を手に笑いながら話し、聞き手も笑っている。ガラスの向こうに工作機械（写真はイメージ）" fill sizes="(max-width: 900px) 100vw, 50vw" />
      </figure>
      <Reveal className="stx">
        <Eyebrow n="02" text="わかります" />
        <h2>
          <span className="nw">現場に出ながら</span>
          <span className="nw">書くのは、</span>
          <span className="nw">無理があって当然。</span>
        </h2>
        <ul className="aru">
          <li>書くことが浮かばない</li>
          <li>時間がない</li>
          <li>パソコンで手が止まる</li>
        </ul>
        <div className="shisay">
          <Image src="/guide/shiori-ask.webp" alt="案内役のしおり" width={76} height={76} />
          <div className="bub maru">
            <small className="who">案内役・しおり</small>だから、AIの私が聞きます。答えをもとに、下書きを作ります。
          </div>
        </div>
      </Reveal>
    </section>
    <Ordinary />
    </>
  );
}

const ORDINARY = [
  { boss: "特別なことは、何もしてないよ", shiori: "その「いつもの段取り」こそ、発注する人が知りたいことです" },
  { boss: "1個から受けるのは、普通でしょ", shiori: "「1個から」は、探している人には大事な条件です" },
  { boss: "測るのは、毎回やってるだけ", shiori: "何で、どこまで測るか。それが安心の材料になります" },
];

/** 「ふつう」が頼む理由になる、を社長としおりのやりとりで見せる（ababai の黄色い図の帯） */
function Ordinary() {
  return (
    <section className="ordinary" id="ordinary">
      <Reveal>
        <h2>
          <span className="nw">その「<em className="hl2">ふつう</em>」が、</span>
          <span className="nw">頼む理由になります。</span>
        </h2>
        <ol className="talks">
          {ORDINARY.map((t) => (
            <li key={t.boss}>
              <p className="boss">
                <span className="who" aria-hidden><IconPerson /></span>
                <span className="b maru">
                  <small>社長</small>「{t.boss}」
                </span>
              </p>
              <p className="shi">
                <span className="b maru">
                  <small>しおり</small>
                  {t.shiori}
                </span>
                <Image src="/guide/shiori-idea.webp" alt="" width={209} height={400} />
              </p>
            </li>
          ))}
        </ol>
        <div className="aha">
          <span className="who" aria-hidden><IconPerson /></span>
          <p className="maru">
            <small>社長</small>
            <b>「……それなら、話せるな」</b>
          </p>
          <Image className="cut" src="/guide/shiori-welldone.webp" alt="うなずく案内役のしおり" width={173} height={400} />
        </div>
        <p className="note">やりとりはイメージです。</p>
      </Reveal>
    </section>
  );
}

/* ---------------- S：解決のしかた ---------------- */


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
  const [statRef, statIn] = useInView<HTMLDivElement>(0.3);
  return (
    <>
      <section className="s white" id="how">
        <Reveal>
          <Eyebrow n="03" text="解決のしかた" />
          <h2>
            <span className="nw">書かない。</span>
            <span className="nw"><em className="hl">答えるだけ。</em></span>
          </h2>
          <p className="one">記事の下書きづくりで社長がやるのは、答えることと、最後に確かめること。掲載は御社で、やり方は手順でご案内します。</p>
        </Reveal>
        <div className="points">
          <Point no="01" img="/guide/shiori-ask.webp" w={193} title={<>文章は書かない。<br /><em>しおりの質問に、答えるだけ。</em></>}
            ill={
              <div className="qa">
                <p className="qq maru">何個から受けていますか？</p>
                <p className="qr">
                  <span className="mic"><IconMic /></span>
                  <span className="wave"><i /><i /><i /><i /><i /><i /><i /></span>
                </p>
                <p className="qt">1個から。試作なら図面なしでも…</p>
              </div>
            }>
            <p>1問ずつ、「なぜ聞くのか」を添えて聞きます。声でも、文字でも答えられます。</p>
            <p className="who-does"><span className="rd"><span className="role">社長・担当者</span>答える</span></p>
          </Point>
          <Point no="02" img="/guide/shiori-point.webp" w={230} flip title={<>設備の一覧に、<br /><em>「仕事の工夫」を足す。</em></>}
            ill={
              <div className="eq" aria-label="設備の一覧に、仕事の工夫を書き添えると、相談しやすくなる">
                <div className="card bad">
                  <h3>いまのホームページ</h3>
                  <div className="tags">
                    <span>高精度</span>
                    <span>短納期</span>
                    <span>最新設備</span>
                  </div>
                </div>
                <span className="op" aria-hidden>＋</span>
                <div className="card good">
                  <h3>仕事の工夫の記事</h3>
                  <ul>
                    <li>1mmのゆがみを抑える治具</li>
                    <li>試作は1個から20個まで</li>
                    <li>図面なしでも相談可</li>
                  </ul>
                </div>
                <span className="op" aria-hidden>＝</span>
                <div className="think">
                  <span className="who" aria-hidden><IconPerson /></span>
                  <p>
                    <small>発注する人の心の声</small>
                    <span className="maru">「ここなら相談できそう」</span>
                  </p>
                </div>
                <small className="eqnote">目指す姿のイメージです。相談を約束するものではありません。</small>
              </div>
            }>
            <p>業種に合った質問を、AIOえらばれ帳独自の製造業データベースから選んで聞き出します。</p>
            <p className="who-does"><span className="rd"><span className="role">しおり</span>聞き出す</span></p>
          </Point>
          <Point no="03" img="/guide/shiori-welldone.webp" w={173} title={<>AIが下書き。<br /><em>確かめて載せるのは御社。</em></>}
            ill={
              <div className="doc">
                <b />
                <i />
                <i />
                <i className="s" />
                <div className="grid13">
                  {Array.from({ length: CHECKS }, (_, i) => (
                    <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            }>
            <p>AIが{CHECKS}項目で伝わりやすさを確かめ、いまの点数と直すヒントを出します。事実は御社で確認し、ホームページに掲載。載せ方は手順で案内します。</p>
            <p className="who-does"><span className="rd"><span className="role ai">AI</span>下書き・確認</span><span className="rd"><span className="role">社長・担当者</span>確かめて掲載</span></p>
          </Point>
        </div>
      </section>

      <section className="s dark" id="proof">
        <Reveal>
          <h2 className="pr-h"><span className="nw">製造業の</span><span className="nw">「何を聞くか」が、</span><span className="nw">そろっている。</span></h2>
          <div className="stats" ref={statRef}>
            <div className="stat">
              <CountUp to={total} suffix="項目" run={statIn} />
              <span><span className="nw">AIOえらばれ帳独自の</span><span className="nw">製造業データベース</span></span>
            </div>
            <div className="stat">
              <CountUp to={industries} suffix="業種" run={statIn} />
              <span>に合わせた質問</span>
            </div>
            <div className="stat">
              <b>毎週</b>
              <span>新しい事例を足して更新</span>
            </div>
            <div className="stat">
              <b>2011年</b>
              <span>から運営会社が続ける聞き取り</span>
            </div>
          </div>
          <p className="note">{asOf}時点の項目数（悩み・発注する人の疑問・事例など。自社で集めて仕分けたもの）</p>
          <div className="chain">
            <div className="lk">
              <small>案内役の質問</small>
              <p className="maru">「ふだん、何で測っていますか？」</p>
            </div>
            <Arrow />
            <div className="lk">
              <small>記事の一文（見本）</small>
              <p>「±0.02mmを目安に、三次元測定機で確認」</p>
            </div>
          </div>
          <div className="midcta">
            <div className="pair">
              <Link className="btn big onai" href={TRY_HREF}>
                <span className="nw">1問答えて、</span>
                <span className="nw">記事の書き出しを見る</span>
                <i className="arw" aria-hidden>→</i>
              </Link>
              <ShiryoBtn place="features" light />
            </div>
            <a className="tlink" href="#try" onClick={onCheck}>
              ホームページの無料点検はこちら
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}

/** POINT 01〜03（ababai の POINT の段）：左に図＋しおりの立ち絵、右に二色の見出し。交互に左右を入れ替える */
function Point({ no, img, w, title, ill, flip = false, children }: { no: string; img: string; w: number; title: React.ReactNode; ill: React.ReactNode; flip?: boolean; children: React.ReactNode }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.15);
  return (
    <div ref={ref} className={`point reveal ${seen ? "in" : ""} ${flip ? "flip" : ""}`}>
      <div className="wrap pt-in">
        <div className="pt-ill">
          <div className="ill">{ill}</div>
          <Image className="cut" src={img} alt="" width={w} height={400} />
        </div>
        <div className="pt-tx">
          <p className="pt-no">
            POINT<b>{no}</b>
          </p>
          <h3>{title}</h3>
          {children}
        </div>
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 28 28" aria-hidden>
      <path d="M4 14h18M15 7l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}


/* ---------------- O：ご提案（料金と、無料の道具2つ） ---------------- */

function Offer({ tool, setTool, tryRef }: { tool: Tool; setTool: (t: Tool) => void; tryRef: React.RefObject<HTMLDivElement | null> }) {
  const open = isSignupOpen();
  return (
    <section className="s" id="price">
      <Reveal>
        <Eyebrow n="04" text="ご提案" />
        <h2>
まずは、登録なし・無料で試せます。
        </h2>
        <div id="try" ref={tryRef}>
          <p className="pick">まずは記事を試す。いまのホームページが気になる方は点検を。</p>
          <div className="tabs" role="tablist" aria-label="無料の道具" style={{ marginTop: 8 }}>
            <button type="button" className="tab" role="tab" aria-selected={tool === "write"} aria-controls="p-write" onClick={() => setTool("write")}>
              記事の書き出し
            </button>
            <button type="button" className="tab" role="tab" aria-selected={tool === "check"} aria-controls="p-check" onClick={() => setTool("check")}>
              ホームページ点検
            </button>
          </div>
          <div className="panel" id="p-write" role="tabpanel" hidden={tool !== "write"}>
            <WriteTool />
          </div>
          <div className="panel" id="p-check" role="tabpanel" hidden={tool !== "check"}>
            <CheckTool />
          </div>
        </div>
        <div className="steps3" aria-label="お申し込みまでの流れ">
          <h3 className="st-h">お申し込みまでの流れ</h3>
          <p className="st-sub">いまできるのは、STEP 1と2。どちらからでも、片方だけでも大丈夫です。</p>
          <ol>
            <li>
              <span className="st-n">STEP 1・いま</span>
              <b>無料で試す</b>
              <span>1問答えて、記事の書き出しを見る。登録なし・メール不要</span>
              <Link className="st-go" href={TRY_HREF}>記事の書き出しを試す</Link>
            </li>
            <li>
              <span className="st-n">STEP 2・いま（希望する方だけ）</span>
              <b>資料で確かめる</b>
              <span>進め方や料金を、資料でゆっくり。メールでお届けします</span>
              <Link className="st-go" href={shiryoHref("steps")}>資料をもらう</Link>
            </li>
            <li className="later">
              <span className="st-n">STEP 3・{open ? "いま" : "受付開始後"}</span>
              <b>有料版を申し込む</b>
              <span>{open ? "カードを登録して、有料版の7日間無料お試しから" : "カードを登録して、有料版の7日間無料お試しから。いまは受付準備中です"}</span>
            </li>
          </ol>
        </div>
        <div className="pr">
          <div className="pcard">
            <div className="yen">
              55,000<small>円／月（税込）</small>
            </div>
            <p className="taxin">税抜50,000円</p>
            <ul className="pts">
              <li>記事は{ARTICLES_PER_MONTH_LABEL}。答えた分だけ下書き</li>
              <li>本数で月額は変わりません</li>
              <li>内容の確認と掲載は御社で</li>
            </ul>
            <ul className="inc">
              <li>記事づくりと{CHECKS}項目の確認</li>
              <li>答えた強みの記録</li>
              <li>ホームページ点検</li>
              <li>
                AIでの紹介状況の確認（決めた質問をAIに<span className="nw">月{MONTHLY_MENTION_CHECKS}回</span>聞き、答えに御社が出るか）
              </li>
              <li>載せ方の案内</li>
              <li>毎月のお知らせ</li>
            </ul>
            <p className="note">対面の聞き取り、ホームページの技術的な直し、自動での掲載、外部サイトへの投稿や、ほかのサイトからリンクを貼ってもらう施策は含みません。</p>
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
                <h3>有料版は、受付準備中</h3>
                <p>新規のお申し込みは準備中です。</p>
                <div id="notify" className="wl" style={{ marginTop: 16 }}>
                  <WaitlistForm source="price" dark />
                </div>
              </>
            )}
            <div className="w-shiryo">
              <span>受付開始のお知らせとは別に、先に中身を確かめたい方は資料を。</span>
              <ShiryoBtn place="price" light />
              <Link className="tlink" href={TRY_HREF}>まずは記事の書き出しを試す（登録なし）</Link>
            </div>
            <div className="terms">
              <span>いまの無料体験・点検・案内の登録：カード不要、<span className="nw">料金はかかりません</span></span>
              <b style={{ marginTop: 6 }}>{open ? "申し込む場合の条件" : "受付開始後に申し込む場合の条件"}</b>
              <span><b>無料期間：</b>初めての方は、申込日を含め7日間無料（カード登録が必要）。7日目までの解約は0円</span>
              <span><b>課金と更新：</b>8日目から月額税込55,000円で毎月自動更新（前日にメールでお知らせ）</span>
              <span><b>解約：</b>マイページからいつでも。更新日の前までに解約すれば次の請求はなく、期間の終わりまで使えます<span className="nw">（日割りの返金はありません）</span></span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** 記事の書き出しを試す。本物は /try?mode=quick（AIが書く）。ここではできあがりの見本を見せて送り出す */
function WriteTool() {
  return (
    <>
      <div className="tool1">
        <h3>1分で、自社の記事の書き出し。</h3>
        <ol>
          <li>会社のことを3つ入れる</li>
          <li>質問に1つ答える（声でも）</li>
          <li>AIがその場で書く</li>
        </ol>
        <Link className="btn big" href={TRY_HREF}>
          <span className="nw">1問答えて、</span>
          <span className="nw">記事の書き出しを見る →</span>
        </Link>
        <p className="note">登録なし・無料。答えた文章は保存しません（文字数と回数だけ数えます）。</p>
      </div>
      <div className="out">
        <div className="ex">
          <small>できあがりの見本（架空の会社）</small>
          <h3>図面がない部品も、現物から1個だけ作り直せます</h3>
          <p>愛知県の山田製作所では、図面が残っていない古い部品を、現物を測って1個だけ作り直しました。</p>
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
        ...searchBots.map((b) => ({ k: b.label, v: b.allowed ? "断る指定は見つかりません" : "読み取りを断る指定あり", ok: b.allowed })),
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
          <label htmlFor="c-url">ホームページのアドレス（URL）</label>
          <p className="note" style={{ margin: "0 0 6px" }}>例：example.co.jp（https:// はなくても大丈夫）</p>
          <input id="c-url" type="url" inputMode="url" autoComplete="url" placeholder="例）https://www.yamada-seisakusho.co.jp" value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "調べています…" : "点検する →"}
        </button>
        <p className="note">AI検索などの読み取りを止める設定がないか、その一部を数秒で確認します。点検にAIは使わず、入力したURLは保存しません。</p>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
      </form>
      <div className="out" aria-live="polite">
        {!result ? (
          <div className="ph">
            <Image src="/guide/shiori-point.webp" alt="" width={140} height={140} style={{ width: 40, height: "auto" }} />
            <span>{busy ? "しおりが、ホームページを見ています…" : "URLを入れると、ここに結果が出ます"}</span>
          </div>
        ) : (
          <div data-testid="public-check-result">
            <small style={{ color: "var(--mute)" }}>点検の結果（{new URL(result.url).hostname}）</small>
            {result.isSample && <p className="sample">見本（試作の環境なので、実際のサイトは開いていません）</p>}
            {result.pageOk && (
              <>
                <p className="sum">
                  確認した{rows.length}項目のうち、読み取りを断る指定などは<b>{rows.filter((r) => !r.ok).length}件</b>
                </p>
                <ul className="checks">
                  {rows
                    .filter((r) => !r.ok)
                    .map((r, i) => (
                      <li key={r.k} className={`${i < shown ? "on" : ""} bad-row`}>
                        <span>{r.k}</span>
                        <span className="warn">{r.v}</span>
                      </li>
                    ))}
                </ul>
                {rows.some((r) => r.ok) && (
                  <details className="okrows">
                    <summary>断る指定などが見つからなかった項目（{rows.filter((r) => r.ok).length}件）</summary>
                    <ul className="checks">
                      {rows
                        .filter((r) => r.ok)
                        .map((r) => (
                          <li key={r.k} className="on">
                            <span>{r.k}</span>
                            <span className="ok">{r.v}</span>
                          </li>
                        ))}
                    </ul>
                  </details>
                )}
              </>
            )}
            <p className="note">設定の一部を確かめた結果です。直しても、読み取りや紹介を保証するものではありません。</p>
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
                <p className="note">英語の意味はわからなくて大丈夫。そのまま送れます。</p>
                <pre className="req">{request}</pre>
                <button type="button" className="ghost" style={{ marginTop: 8, fontSize: 14 }} onClick={() => navigator.clipboard.writeText(request).then(() => setCopied(true), () => setCopied(false))}>
                  {copied ? "写しました" : "この文を写す"}
                </button>
              </details>
            )}
            <div className="lead-box">
              <div className="wl">
                {isSignupOpen() ? (
                  <Link className="btn" href={SIGNUP_HREF}>
                    7日間の無料お試しを始める
                  </Link>
                ) : (
                  <>
                    <p className="nx">仕事の工夫を伝える記事も、試せます。</p>
                    <Link className="btn" href={TRY_HREF}>
                      <span className="nw">1問答えて、</span>
                      <span className="nw">記事の書き出しを見る →</span>
                    </Link>
                    <a className="micro" href="#notify" style={{ display: "block", marginTop: 10, textDecoration: "underline" }}>
                      有料版の受付開始メールを受け取る ↓
                    </a>
                  </>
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
        <Eyebrow n="05" text="向いている会社" />
        <h2>こんな社長に向いています。</h2>
        <div className="fit">
          <div>
            <h3>向いています</h3>
            <ul>
              <li>製造業の一人親方〜30人</li>
              <li>文章は苦手、仕事の話ならできる</li>
              <li>記事を自分の目で確かめられる</li>
            </ul>
          </div>
          <div className="no">
            <h3>向いていません</h3>
            <ul>
              <li>確かめずに自動で載せたい</li>
              <li>紹介や問い合わせの数の約束がほしい</li>
            </ul>
          </div>
        </div>
        <div id="faq" className="faqw">
          <h3>よくある質問</h3>
          {FAQ.slice(0, 4).map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
          {FAQ.length > 4 && (
            <details className="more">
              <summary>ほかの質問を見る（{FAQ.length - 4}件）</summary>
              {FAQ.slice(4).map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </details>
          )}
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd() }} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd()).replace(/</g, "\\u003c") }} />
        </div>
      </Reveal>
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
    <>
    <Ticker tone="dark" words={["うまく話せなくても大丈夫", "最近の工夫を、ひとつだけ", "記事の体験は登録なし・無料", "記事の体験は、メール・電話番号も不要"]} />
    <section className="final">
      <div className="wrap fin-in">
        <div>
        <Eyebrow n="06" text="まずは1問" />
        <div className="fin-say">
          <Image src="/guide/shiori-cheer.webp" alt="案内役のしおり" width={239} height={400} />
          <p className="say maru">うまく話せなくても大丈夫。最近の工夫を、ひとつだけ。</p>
        </div>
        <h2>
          <span className="nw">あなたの仕事なら、</span>
          <br />
          <span className="nw">どんな記事になるか。</span>
        </h2>
        <div className="ctas">
          <div className="pair">
            <Link className="btn big" href={TRY_HREF}>
              <span className="nw">1問答えて、</span>
              <span className="nw">記事の書き出しを見る</span>
              <i className="arw" aria-hidden>→</i>
            </Link>
            <ShiryoBtn place="final" />
          </div>
          <a className="tlink up" href="#try" onClick={onCheck}>
            ホームページを無料で点検
          </a>
        </div>
        <p className="fin-meta">記事の体験は、登録なし・無料。メールアドレスも電話番号もいりません。</p>
        </div>
        <div className="fin-ill" aria-hidden>
          <div className="qa">
            <p className="qq maru">最近、いちばん工夫した仕事は？</p>
            <p className="qr">
              <span className="mic"><IconMic /></span>
              <span className="wave"><i /><i /><i /><i /><i /><i /><i /></span>
            </p>
            <p className="qt">薄い板の溶接で、ゆがみを…</p>
            <p className="qd"><span>記事の書き出し（見本）</span>厚さ1mmのステンレスで、溶接のゆがみを抑える工夫</p>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}
