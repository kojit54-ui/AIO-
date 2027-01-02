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
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COMPANY, serviceJsonLd } from "@/lib/about";
import { SiteFooter, SiteHeader, useStartLink } from "@/components/site";
import { useInView } from "@/components/landing";
import { FAQ } from "@/lib/faq";
import { SIGNUP_HREF, TRY_HREF, isSignupOpen } from "@/lib/signup";
import {
  EARLY_SEATS_PER_TIER,
  EARLY_TIERS,
  EARLY_TOTAL_SEATS,
  launchOfferShown,
} from "@/lib/billing/launchOffer";
import { WaitlistForm } from "@/components/WaitlistForm";
import { VoiceInput } from "@/components/VoiceInput";
import { trackEvent } from "@/lib/analytics";
import { saveHeroAnswer } from "@/lib/tryoutCarry";
import { AIO_CHECK_LIST } from "@/lib/aioCheck";
import { ARTICLES_PER_MONTH_LABEL } from "@/lib/articleQuota";
import { MONTHLY_MENTION_CHECKS } from "@/lib/growth/mentionQuestions";
import {
  type AiReadableResult,
  readableAdvice,
  requestToWebCompany,
} from "@/lib/growth/aiReadable";
import type { MfgShowcase } from "@/lib/manufacturing";

const CHECKS = AIO_CHECK_LIST.length;

type Tool = "write" | "check";

export function Welcome({
  makers,
  asOf,
}: {
  makers: MfgShowcase;
  asOf: string;
}) {
  const { signedIn, href } = useStartLink();
  // 2026-12-27 作り直し：記事の書き出しは最初の画面で試せるので、ここは先に「ホームページの点検」を見せる（採点で「体験の入口が重複」）
  const [tool, setTool] = useState<Tool>("check");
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
    [heroRef.current, tryRef.current, endRef.current].forEach(
      (el) => el && io.observe(el),
    );
    return () => io.disconnect();
  }, []);

  const openCheck = () => setTool("check");

  return (
    <>
      <SiteHeader shiryoFrom="welcome-header" />
      <div className="lp">
        <main>
          <Hero
            heroRef={heroRef}
            signedIn={signedIn}
            href={href}
            total={makers.total}
            industries={makers.industries}
            asOf={asOf}
          />
          <Peek />
          <Problem />
          <BkBand place="band1" title="設備一覧に、仕事の工夫を書き足しませんか。" />
          <Affinity />
          <Solution
            total={makers.total}
            industries={makers.industries}
            asOf={asOf}
            onCheck={openCheck}
          />
          <Offer tool={tool} setTool={setTool} tryRef={tryRef} />
          <Narrow />
          <BkBand place="band2" title="まずは1問。答えるだけで、記事の書き出しに。" />
        </main>
        <div ref={endRef}>
          <FinalCall onCheck={openCheck} />
        </div>
        <div className={`dock ${dockHidden ? "hide" : ""}`}>
          <ShiryoBtn place="dock" size="sm" />
          <TryBtn size="sm" />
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

/**
 * 入口ページのボタンは2種類×2サイズだけ（2026-12-27 田村さん「ボタンを揃えてほしい」・3者合意）。
 * 主＝試す（青の塗り）、副＝資料（白地に青い枠）。形・高さ・角・影・矢印・字の大きさは同じで、色だけで主を前に出す。
 * 中身は1行だけ。「無料」「メールでお届け」などの補足はボタンの上の札（.cap）に出す。
 * lg＝本文の中、sm＝下の固定帯（上の帯は SiteHeader が同じ決まりで出す）。矢印は右はしの決まった位置。
 */
/**
 * 2026-12-28 田村さん「こうゆう。ボタンの。」（言葉に強弱のある大きな帯のボタン）。
 * 途中と最後の「試す」は、この帯1つで見せる。行き先は TryBtn と同じ。
 */
function BigTry({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link className={`bcta ${onDark ? "on-dark" : ""}`} href={TRY_HREF}>
      <span className="bcta-hand" aria-hidden>
        <svg viewBox="0 0 48 32">
          <path d="M3 12.5h22.5a3.2 3.2 0 0 1 0 6.4H19M19 18.9h4.5a3 3 0 0 1 0 6H18M18 24.9h3a2.8 2.8 0 0 1 0 5.6h-8.5C7 30.5 3 26.7 3 21.5v-9M3 12.5c4-1 7.5-4.2 9-9.5 3-.6 4.5 2.2 3.5 5L14.5 12.5h18a3.2 3.2 0 0 1 0 6.4" />
        </svg>
      </span>
      <span className="bcta-t">
        <span className="bcta-main">
          <em>1問</em>
          <span className="nw">答えて、</span>
          <span className="nw">書き出しを見る</span>
        </span>
        <span className="bcta-sub">
          <span className="nw">登録なし・無料。</span>
          <span className="nw">メールアドレスもいりません</span>
        </span>
      </span>
      <span className="bcta-go" aria-hidden>
        →
      </span>
      <Image
        className="bcta-who"
        src="/welcome/hero-shacho-3.webp"
        alt=""
        width={457}
        height={615}
      />
    </Link>
  );
}

function TryBtn({
  size = "lg",
  onDark = false,
}: {
  size?: "lg" | "sm";
  onDark?: boolean;
}) {
  return (
    <Link
      className={`pb main ${size} ${onDark ? "on-dark" : ""}`}
      href={TRY_HREF}
    >
      <span className="pb-t">
        {size === "sm" ? "無料で試す" : "1問答えて、記事の書き出しを見る"}
      </span>
      <i className="pb-a" aria-hidden>
        →
      </i>
    </Link>
  );
}

/** 資料をもらう（文言は田村さんの指定のまま・どこでも同じ）。from を付けて /shiryo へ */
function ShiryoBtn({
  place,
  size = "lg",
  onDark = false,
}: {
  place: string;
  size?: "lg" | "sm";
  onDark?: boolean;
}) {
  return (
    <Link
      className={`pb sub ${size} ${onDark ? "on-dark" : ""}`}
      href={shiryoHref(place)}
    >
      <span className="pb-t">資料をもらう</span>
      <i className="pb-a" aria-hidden>
        →
      </i>
    </Link>
  );
}

/** ボタンと、その上の札（押す前に分かってほしい条件） */
function CtaCap({ cap, children }: { cap: string; children: React.ReactNode }) {
  return (
    <div className="cta-c">
      <span className="cap">{cap}</span>
      {children}
    </div>
  );
}

const CAP_TRY = "登録なし・無料";
const CAP_BOOK = "無料・メールでお届け";

/** 画面に入ったら .in を付ける（ふわっと出す） */
function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [ref, seen] = useInView<HTMLDivElement>(0.12);
  return (
    <div ref={ref} className={`wrap reveal ${seen ? "in" : ""} ${className}`}>
      {children}
    </div>
  );
}

function Eyebrow({
  n,
  text,
  light = false,
}: {
  n: string;
  text: string;
  light?: boolean;
}) {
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

function Hero({
  heroRef,
  signedIn,
  href,
  total,
  industries,
  asOf,
}: {
  heroRef: React.RefObject<HTMLElement | null>;
  signedIn: boolean;
  href: string;
  total: number;
  industries: number;
  asOf: string;
}) {
  // 2027-01-01 田村さん「この形につくりなおしてください」（トップページ対決で1位のB案を磨いた見本）。
  // - 大見出しは田村さんの言葉のまま、「最高」だけ極端に大きく。「喋るだけ」はその下の一文で見せる
  // - 最初の画面のボタンは1つ（田村さん「2つだと目移りする。1個に絞って、大きさで」）。資料はヘッダーの文字のリンクだけ
  // - 色はブランドの決まり（docs/BRAND.md）：見出しの強調は藍、下に真鍮の帯、押す所は画面の青。赤・橙は使わない
  //   （田村さん「ボタンの赤はどぎつい。最高の赤は注意喚起の意味が強すぎる」）
  // - 見出しが約束に読まれないよう、ボタンの下に「問い合わせの数をお約束するものではありません」（docs/DECISIONS.md 2026-12-19）
  const early = isSignupOpen() && launchOfferShown();
  return (
    <section className="mh" ref={heroRef} aria-labelledby="mh-title">
      {/* 2027-01-02 田村さん「Backlogに寄せた案」：最初の画面を色の帯にし、帯の下に時点の注記つきの数字を並べる（スキル saas-lp-kata） */}
      <div className="bk-band">
      <div className="wrap mh-in">
        <div className="mh-text">
          <p className="mh-badge">
            <i aria-hidden />
            製造業の、一人親方から30人ほどの会社へ
          </p>
          <h1 id="mh-title" className="mh-h1">
            <span className="l">ホームページから、</span>
            <span className="l">
              しっかり<span className="big">問い合わせ</span>が
            </span>
            <span className="l">
              入ったら、<span className="xl">最高</span>ですよね。
            </span>
          </h1>
          <p className="mh-sub">
            そのために、社長は<b>喋るだけ</b>。
            <span className="nw">技術記事の下書きができます。</span>
          </p>
          <div className="mh-cta">
            <p className="mh-cta-label">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 5v14M19 12l-7 7-7-7" />
              </svg>
              まずは、売り込みなしで試せます
            </p>
            <Link className="mh-btn" href={TRY_HREF}>
              <span className="mh-btn-t">
                <small>登録・カード・メールアドレス不要</small>
                1問答えて、記事の書き出しを見る
              </span>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            {early && (
              <p className="mh-price">
                先着{EARLY_SEATS_PER_TIER}社は
                <b>
                  月{EARLY_TIERS[0].priceIncl.toLocaleString("ja-JP")}
                  <small>円</small>
                </b>
                <small>（税込）</small>
                <s>通常は月55,000円（税込）</s>
              </p>
            )}
            <p className="mh-note">問い合わせの数をお約束するものではありません。</p>
          </div>
          {signedIn && (
            <Link className="tlink mh-cont" href={href}>
              ログイン中です。続きから
            </Link>
          )}
        </div>
        <div className="mh-art">
          <Image
            className="mh-team"
            src="/welcome/hero-team-7.webp"
            alt="町工場の社長が笑顔でスマホに仕事の工夫を話し、事務の人と職人が見守っている挿絵"
            width={1224}
            height={626}
            priority
          />
          <div className="mh-navi">
            <Navi />
            <p className="mh-say maru">
              <b>聞き役は、わたしです。</b>
              1問ずつ聞くので、答えるだけで大丈夫です。
            </p>
          </div>
        </div>
      </div>
      <div className="wrap bk-nums">
        <ul aria-label="数字で見るAIOえらばれ帳">
          <li>
            <span className="k">製造業の<br />データベース</span>
            <b>{total.toLocaleString("ja-JP")}</b>
            <span className="u">項目<sup>※1</sup></span>
          </li>
          <li>
            <span className="k">業種に<br />合わせた質問</span>
            <b>{industries}</b>
            <span className="u">業種<sup>※1</sup></span>
          </li>
          <li>
            <span className="k">運営会社の<br />聞き取り</span>
            <b>2011</b>
            <span className="u">年から<sup>※2</sup></span>
          </li>
        </ul>
        <p>
          ※1 {asOf}時点。悩み・発注する人の疑問・事例など、自社で集めて仕分けた項目の数。
          ※2 運営会社の設立（{COMPANY.founded}）から。
        </p>
      </div>
      </div>
      <ul className="wrap mh-points" aria-label="安心してほしいこと">
        <li>
          <svg viewBox="0 0 24 24" aria-hidden>
            <rect x="4" y="5" width="16" height="15" rx="2" />
            <path d="M4 10h16M9 3v4M15 3v4" />
          </svg>
          <span>
            <b>書かなくて大丈夫</b>声でも箇条書きでも答えられます
          </span>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M9 11l3 3 8-8" />
            <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
          </svg>
          <span>
            <b>勝手に載せません</b>確かめて載せるのは御社です
          </span>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
            <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 16h.01" />
          </svg>
          <span>
            <b>あいまいなら聞き返し</b>しおりが1問ずつ聞きます
          </span>
        </li>
      </ul>
      <div className="wrap c6-talk">
        <Image
          className="c6-gen"
          src="/guide/gen-think.webp"
          alt=""
          width={265}
          height={400}
        />
        <div className="c6-phone">
          <span className="c6-ph-bar" aria-hidden>
            しおりと話す
          </span>
          <div className="c6-bubs">
            <p className="c6-b s">
              <small>しおり（AIの案内役）</small>
              最近、いちばん工夫した仕事は何ですか？
            </p>
            <p className="c6-b g">
              <small>社長</small>
              特別なことはしてないよ。薄い板を治具で押さえて溶接するくらいかな
            </p>
            <p className="c6-b s">
              <small>しおり</small>
              それです。発注する人が知りたいのは、その段取りです
            </p>
            <p className="c6-cap">やりとりはイメージです。</p>
          </div>
          <div className="c6-ph-doc" aria-hidden>
            <small>記事の下書き（見本）</small>
            <b>厚さ1mmのステンレスで、溶接のゆがみを抑える工夫</b>
          </div>
        </div>
        <AskTurn />
        <Image
          className="c6-shi"
          src="/guide/shiori-point.webp"
          alt=""
          width={230}
          height={400}
        />
      </div>
    </section>
  );
}

/**
 * 会話の最後の吹き出し＝あなたの番。本物の入力欄で、押すと /try の続き（会社のことを聞いてから書き出しづくり）へ。
 * 入れた内容はアドレスに載せず、このタブの中だけで渡す（src/lib/tryoutCarry.ts）。ここでは送らない・保存しない。
 * 何も書かずに押しても、/try の最初から試せる。
 */
function AskTurn() {
  const router = useRouter();
  const [story, setStory] = useState("");
  // 2026-12-27 採点（社長役）「いきなり何を書くか手が止まる」→ 迷った時の手がかりと、例文のまま試せるボタン
  const EXAMPLE =
    "厚さ1mmのステンレスを、ゆがまないよう自社の治具で押さえて溶接してる";
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    saveHeroAnswer({ company: "", region: "", job: "", story });
    trackEvent("hero_ask", { filled: story.trim().length >= 5 ? 1 : 0 });
    router.push(TRY_HREF);
  };
  return (
    <form className="c6-ask" action="/try" method="get" onSubmit={go}>
      <input type="hidden" name="mode" value="quick" />
      <p className="c6-b s c6-turn">
        <small>しおり</small>
        <span id="c6-q">社長の工夫も、ひと言どうぞ。</span>
        <em>{CAP_TRY}</em>
      </p>
      <div className="c6-b g c6-in-b">
        <small>
          <span className="c6-pc-only">あなた</span>
          <span className="c6-sp-only">あなたの番です（{CAP_TRY}）</span>
        </small>
        <span className="c6-hint">
          <span className="c6-pc-only">迷ったら：困った加工／喜ばれた仕事</span>
          <span className="c6-sp-only">迷ったら：困った加工・喜ばれた仕事</span>
        </span>
        <textarea
          aria-labelledby="c6-q"
          value={story}
          onChange={(e) => setStory(e.target.value)}
          rows={2}
          maxLength={400}
          placeholder={`例）${EXAMPLE}`}
        />
        <VoiceInput
          quiet
          onText={(said) =>
            setStory((o) =>
              (o
                ? `${o}${/[。、\n]$/.test(o) ? "" : "。"}${said}`
                : said
              ).slice(0, 400),
            )
          }
        />
        {!story && (
          <button
            type="button"
            className="c6-exb"
            onClick={() => setStory(EXAMPLE)}
          >
            例文を入れて試す
          </button>
        )}
      </div>
      <button type="submit" className="pb main lg c6-go">
        <span className="pb-t">この答えで、書き出しを見る</span>
        <i className="pb-a" aria-hidden>
          →
        </i>
      </button>
      <p className="c6-note">登録・カード不要。答えは保存しません。</p>
    </form>
  );
}

// 2026-12-20 田村さん「ホームページからしっかり問い合わせが入ったら最高ですよね。最近売上が減ってきた、価格転嫁しづらくて利益が減ってきた…など悩みをいくつか。PASONAで。読ませる文字は大きく」
const FUTURE_MAIL = "薄い板の溶接、試作20個でも相談できますか？";

/**
 * 答えると、こうなります（2026-12-27 作り直し）。最初の画面のすぐ下で、質問カードの答えの行き先を1本の例で見せる。
 * 社長のひと言 → 記事の書き出し → 相談が届く（目指す姿・架空の例。約束しない）。例は入口ページ全体で同じ「薄い板の溶接」
 */
function Peek() {
  return (
    <section className="a6-peek" aria-labelledby="a6-peek-h">
      <div className="wrap">
        <h2 id="a6-peek-h">答えると、こうなります。</h2>
        <p className="a6-peek-lead">
          社長のひと言が、発注する人の読む記事に。
          <span className="a6-ex">架空の例</span>
        </p>
        <ol className="a6-flow">
          <li className="a6-f1">
            <span className="a6-n">社長のひと言</span>
            <div className="a6-say">
              <Image src="/welcome/gen-face-3.webp" alt="" width={56} height={56} />
              <p>
                厚さ1mmのステンレスを、ゆがまないよう自社の治具で押さえて溶接してる。試作は1個から20個まで受けてるよ。
              </p>
            </div>
          </li>
          <li className="a6-f2">
            <span className="a6-n">記事の書き出し</span>
            <div className="a6-doc">
              <p className="a6-doc-h">
                厚さ1mmのステンレスで、溶接のゆがみを抑える工夫
              </p>
              <p>
                薄い板は、熱でゆがみやすい材料です。当社では、自社でつくった治具で板を押さえてから溶接します。試作は1個から20個まで…
              </p>
            </div>
          </li>
          <li className="a6-f3">
            <span className="a6-n">目指す姿</span>
            <div className="a6-mail">
              <p className="a6-mail-from">
                <span className="ic">
                  <IconMail />
                </span>
                <span>
                  <b>ホームページのお問い合わせ</b>
                  <small>新しい相談</small>
                </span>
              </p>
              <p className="a6-mail-sub">{FUTURE_MAIL}</p>
            </div>
          </li>
        </ol>
        <p className="a6-peek-note">
          <span className="nw">ひと言・記事・相談は、どれも架空の例です。</span>
          <span className="nw">紹介や相談の数は約束しません。</span>
          <span className="nw">記事は御社で確かめてから載せます。</span>
        </p>
      </div>
    </section>
  );
}

function IconQ() {
  return (
    <span className="qi" aria-hidden>
      Q
    </span>
  );
}

/** 実物の資料の表紙（1冊）。資料の案内のそばに置く */
function Cover() {
  return (
    <figure className="cover" aria-hidden>
      <Image
        src="/shiryo/cover.jpg"
        alt=""
        width={1123}
        height={794}
        sizes="260px"
      />
    </figure>
  );
}

function IconAsk() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M4 5h16v10H9l-4 4v-4H4z" />
      <path d="M10 9.2a2 2 0 1 1 2.6 1.9c-.4.1-.6.5-.6.9v.4M12 13.6v.1" />
    </svg>
  );
}
function IconWhy() {
  return (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 7.6v.1" />
    </svg>
  );
}
function IconDoc() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 15.5h6" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg viewBox="0 0 24 24">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12.2l2.8 2.8L16.5 9" />
    </svg>
  );
}
function IconBrowser() {
  return (
    <svg viewBox="0 0 24 24">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 9h18M6 7h.1M8.5 7h.1" />
    </svg>
  );
}
function IconSearch() {
  return (
    <svg viewBox="0 0 24 24">
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
    </svg>
  );
}
function IconEye() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}
function IconUp() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19h14" />
    </svg>
  );
}
function IconMic() {
  return (
    <svg viewBox="0 0 24 24">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </svg>
  );
}
function IconMail() {
  return (
    <svg viewBox="0 0 24 24">
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3.5 7l8.5 6.5L20.5 7" />
    </svg>
  );
}

/** 料金のひとこと。PCは見出しの下、スマホは見本のカードの下に出す（隠さない） */
function Problem() {
  return (
    <section className="s white" id="problem">
      <Reveal>
        <Eyebrow n="01" text="製造業のホームページで、よくあること" />
        <h2>
          <span className="nw">腕はいいのに、</span>
          <span className="nw">ホームページは</span>
          <span className="nw">
            <b className="hk">設備一覧だけ。</b>
          </span>
        </h2>
        <p className="lead">
          <span className="nw">設備の名前だけでは、</span>
          <span className="nw">頼める仕事が伝わりません。</span>
        </p>
        <div
          className="ba"
          aria-label="設備の一覧だけのホームページに、仕事の工夫の記事を書き足すと、発注する人が相談しやすくなる"
        >
          <div className="bcard before">
            <div className="bw-bar">
              <i />
              <i />
              <i />
              <span>example.co.jp/設備一覧</span>
            </div>
            <div className="bw-in">
              <span className="btag">
                <i>BEFORE</i>
                <b>いまのホームページ</b>
              </span>
              <dl>
                <div>
                  <dt>マシニングセンタ</dt>
                  <dd>3台</dd>
                </div>
                <div>
                  <dt>レーザー溶接機</dt>
                  <dd>1台</dd>
                </div>
                <div>
                  <dt>プレスブレーキ</dt>
                  <dd>2台</dd>
                </div>
              </dl>
              <p className="voice">発注する人「で、何を頼めるの？」</p>
            </div>
          </div>
          <div className="bmid" aria-hidden>
            <span>
              仕事の工夫を
              <br />
              書き足す
            </span>
            <svg viewBox="0 0 48 24">
              <path d="M2 12h40M32 3l10 9-10 9" />
            </svg>
          </div>
          <div className="bcard after">
            <div className="bw-bar">
              <i />
              <i />
              <i />
              <span>example.co.jp/記事</span>
            </div>
            <div className="bw-in">
              <span className="btag">
                <i>AFTER</i>
                <b>記事を書き足したホームページ</b>
                <small>架空の例</small>
              </span>
              <h3>厚さ1mmのステンレスで、溶接のゆがみを抑える工夫</h3>
              <ul>
                <li>ゆがみを抑える自社の治具</li>
                <li>試作は1個から20個まで</li>
                <li>図面なしでも相談可</li>
              </ul>
              <p className="voice ok">
                <small>発注する人の心の声</small>「ここなら相談できそう」
              </p>
            </div>
          </div>
        </div>
        <p className="ba-band">
          <span className="nw">設備一覧は、そのまま。</span>
          <span className="nw">仕事の工夫を書き足すだけです。</span>
        </p>
        <small className="eqnote">
          目指す姿のイメージ（架空の例）です。相談を約束するものではありません。
        </small>
      </Reveal>
    </section>
  );
}

/* ---------------- A：わかります ---------------- */

function Affinity() {
  return (
    <section className="s split" id="affinity">
      {/* 2026-12-31 写真（AIの写真）をやめ、最初の画面と同じ平塗りの社長＋案内役のしおりに。しおりは丸枠と名札で、場面の人物とは別の絵柄だと分かるように */}
      <figure className="sph sph-ill">
        <Image
          src="/welcome/genba-shacho-1.webp"
          alt="町工場の現場で、社長が部品を手にしたまま、スマホをちらっと見ている挿絵"
          width={1200}
          height={896}
          className="sph-scene"
        />
      </figure>
      <Reveal className="stx">
        <Eyebrow n="02" text="忙しい社長へ" />
        <h2>
          <span className="nw">現場に出ながら、</span>
          <span className="nw">記事は<b className="hk">書けません。</b></span>
        </h2>
        <p className="lead">だから、しおりが聞きます。書かなくて大丈夫です。</p>
        <div className="sph-say">
          <Navi className="sm" />
          <p className="sph-bub">話すだけで、<br />記事のもとになります。</p>
        </div>
        {/* 2026-12-28 田村さん「スクロールしてもまた文字。図解・挿絵が要る」→ 聞き方3つを絵と一言に */}
        <ul className="fig3" aria-label="しおりの聞き方">
          <li>
            <span className="fi">
              <IconAsk />
            </span>
            <b>
              あいまいなら、
              <br />
              聞き返す
            </b>
          </li>
          <li>
            <span className="fi">
              <IconWhy />
            </span>
            <b>
              なぜ聞くかを
              <br />
              先に伝える
            </b>
          </li>
          <li>
            <span className="fi">
              <IconMic />
            </span>
            <b>
              声でも
              <br />
              箇条書きでも
            </b>
          </li>
        </ul>
      </Reveal>
    </section>
  );
}

/* ---------------- S：解決のしかた ---------------- */

function CountUp({
  to,
  suffix,
  run,
}: {
  to: number;
  suffix: string;
  run: boolean;
}) {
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
      <small className="u">{suffix}</small>
    </b>
  );
}

function Solution({
  total,
  industries,
  asOf,
  onCheck,
}: {
  total: number;
  industries: number;
  asOf: string;
  onCheck: () => void;
}) {
  const [statRef, statIn] = useInView<HTMLDivElement>(0.3);
  return (
    <>
      <section className="s white" id="how">
        <Reveal>
          <Eyebrow n="03" text="やることは、3つだけ" />
          <h2>
            <span className="nw">声で答えて、</span>
            <span className="nw"><b className="hk">技術記事の下書き</b>に。</span>
          </h2>
          <p className="lead">
            <span className="nw">確かめて載せるのは御社です。</span>
          </p>
          <ol className="steps-s v2">
            <li>
              <span className="sn">
                STEP<b>1</b>
              </span>
              <span className="by">
                御社<small>答える</small>
              </span>
              <h3>声で答える</h3>
              <div className="scr" aria-hidden>
                <p className="qq maru">何個から受けていますか？</p>
                <p className="qr">
                  <span className="mic">
                    <IconMic />
                  </span>
                  <span className="wave">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </p>
                <p className="qt">1個から。20個くらいまでなら…</p>
              </div>
            </li>
            <li>
              <span className="sn">
                STEP<b>2</b>
              </span>
              <span className="by ai">
                AI<small>下書き・点検</small>
              </span>
              <h3>下書きになる</h3>
              <div className="scr doc2" aria-hidden>
                <small>記事の下書き（見本）</small>
                <b>厚さ1mmのステンレスで、溶接のゆがみを抑える工夫</b>
                <span className="dt">
                  厚さ1mmの板は熱で変形しやすいため、自社の治具で押さえてから溶接します。
                </span>
              </div>
              <span className="chk out">AIの点検：{CHECKS}項目</span>
            </li>
            <li>
              <span className="sn">
                STEP<b>3</b>
              </span>
              <span className="by">
                御社<small>確かめて掲載</small>
              </span>
              <h3>確かめて載せる</h3>
              {/* 2026-12-27 採点（社長役）「載せる作業が自分にできるか」がいちばんの止まる所 → メールで渡す道を先に、自分で載せる画面は後に（新しい有料の代行は約束しない） */}
              <div className="st-flow" aria-label="載せ方">
                <ol>
                  <li>
                    <span className="fi">
                      <IconEye />
                    </span>
                    確かめる
                  </li>
                  <li>
                    <span className="fi">
                      <IconDoc />
                    </span>
                    コピー
                  </li>
                  <li>
                    <span className="fi">
                      <IconUp />
                    </span>
                    貼って公開
                  </li>
                </ol>
                <p>
                  <span className="fi">
                    <IconMail />
                  </span>
                  <span>
                    自分で載せない時は、制作会社へメールで送れます
                    <small>（掲載の作業と費用は、その会社との取り決め）</small>
                  </span>
                </p>
              </div>
            </li>
          </ol>
        </Reveal>
      </section>

      <section className="s dark" id="proof">
        <Reveal>
          <h3 className="pr-h">
            <span className="nw">製造業の</span>
            <span className="nw">「何を聞くか」が、</span>
            <span className="nw">そろっています。</span>
          </h3>
          <div className="stats" ref={statRef}>
            <div className="stat">
              <CountUp to={total} suffix="項目" run={statIn} />
              <span>
                <span className="nw">AIOえらばれ帳独自の</span>
                <span className="nw">製造業データベース</span>
              </span>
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
              <b>
                2011<small className="u">年</small>
              </b>
              <span>から運営会社が続ける聞き取り</span>
            </div>
          </div>
          <p className="note">
            {asOf}
            時点の項目数（悩み・発注する人の疑問・事例など。自社で集めて仕分けたもの）
          </p>
          <div className="midcta withbook">
            <div className="pbpair">
              <BigTry />
              <CtaCap cap={CAP_BOOK}>
                <ShiryoBtn place="features" onDark />
              </CtaCap>
            </div>
            <a className="tlink" href="#try" onClick={onCheck}>
              ホームページの無料点検を試す
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}

function Offer({
  tool,
  setTool,
  tryRef,
}: {
  tool: Tool;
  setTool: (t: Tool) => void;
  tryRef: React.RefObject<HTMLDivElement | null>;
}) {
  const open = isSignupOpen();
  return (
    <section className="s" id="price">
      <Reveal>
        <Eyebrow n="04" text="料金と、始め方" />
        <h2>
          <span className="nw"><b className="hk">料金</b>と、</span>
          <span className="nw">任せること、</span>
          <span className="nw">御社で行うこと</span>
        </h2>
        <p className="lead">
          <span className="nw">月額55,000円（税込）。</span>
          {open && launchOfferShown() && (
            <span className="nw">
              いまは先着{EARLY_SEATS_PER_TIER}社まで月額
              {EARLY_TIERS[0].priceIncl.toLocaleString("ja-JP")}円（税込）。
            </span>
          )}
          <span className="nw">記事は{ARTICLES_PER_MONTH_LABEL}。</span>
          <span className="nw">
            {open
              ? "7日間の無料お試しから始められます。"
              : "有料版は受付準備中です。"}
          </span>
        </p>
        <ul className="free2">
          <li>
            <b>記事の書き出しの体験</b>登録なし・カード不要
          </li>
          {open && (
            <li>
              <b>有料版の7日間お試し</b>カードの登録が必要。8日目から月額
            </li>
          )}
        </ul>
        {/* 2026-12-28 文字の表の前に、分担を絵で（任せること／御社で行うこと） */}
        <div className="duty" aria-label="任せることと、御社で行うこと">
          <div className="duty-c ai">
            <h3>任せること</h3>
            <ul>
              <li>
                <span className="fi">
                  <IconAsk />
                </span>
                質問して聞き返す
              </li>
              <li>
                <span className="fi">
                  <IconDoc />
                </span>
                記事の下書き
              </li>
              <li>
                <span className="fi">
                  <IconCheck />
                </span>
                {CHECKS}項目の点検
              </li>
              <li>
                <span className="fi">
                  <IconBrowser />
                </span>
                ホームページ点検
              </li>
              <li>
                <span className="fi">
                  <IconSearch />
                </span>
                AIでの紹介を月{MONTHLY_MENTION_CHECKS}回確認
              </li>
              <li>
                <span className="fi">
                  <IconMail />
                </span>
                毎月のお知らせ
              </li>
            </ul>
          </div>
          <div className="duty-c you">
            <h3>御社で行うこと</h3>
            <ul>
              <li>
                <span className="fi">
                  <IconMic />
                </span>
                質問に答える
              </li>
              <li>
                <span className="fi">
                  <IconEye />
                </span>
                事実を確かめる
              </li>
              <li>
                <span className="fi">
                  <IconUp />
                </span>
                ホームページに載せる
              </li>
            </ul>
          </div>
        </div>
        <h3 className="pr-sub">有料版の内容</h3>
        <div className="pr">
          <div className="pcard ptab" id="price-table">
            <table>
              <tbody>
                <tr>
                  <th scope="row">月額</th>
                  <td>
                    <span className="yen">
                      55,000<small>円／月（税込）</small>
                    </span>
                    <span className="taxin">
                      税抜50,000円。本数で月額は変わりません
                    </span>
                  </td>
                </tr>
                <tr>
                  <th scope="row">記事</th>
                  <td>{ARTICLES_PER_MONTH_LABEL}。答えた分だけ下書き</td>
                </tr>
                <tr>
                  <th scope="row">御社で行うこと</th>
                  <td>質問に答えること、事実の確認と掲載</td>
                </tr>
                <tr>
                  <th scope="row">含まれないこと</th>
                  <td>
                    対面の聞き取り、ホームページの技術的な直し、自動での掲載、外部サイトへの投稿や、ほかのサイトからリンクを貼ってもらう施策
                  </td>
                </tr>
              </tbody>
            </table>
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
                {launchOfferShown() && (
                  <div className="launch">
                    <b className="launch-tag">
                      先着{EARLY_TOTAL_SEATS}社の段階価格
                    </b>
                    <p className="launch-h">
                      先着{EARLY_SEATS_PER_TIER}社は
                      <span className="nw">
                        月額{EARLY_TIERS[0].priceIncl.toLocaleString("ja-JP")}
                        円（税込）
                      </span>
                    </p>
                    <p className="launch-s">
                      税抜{EARLY_TIERS[0].priceEx / 10_000}万円。
                      {EARLY_TIERS.slice(1)
                        .map(
                          (t) =>
                            `${t.from}社目から税込${t.priceIncl.toLocaleString("ja-JP")}円`,
                        )
                        .join("、")}
                      。申し込んだ時点の値段が、解約するまでずっと続きます。
                    </p>
                  </div>
                )}
                <p className="w-flow">
                  カードを登録 → 7日間無料（<strong className="ky">7日目までの解約は0円</strong>）→
                  8日目から月額。解約はマイページからいつでも。
                </p>
                <Link href={SIGNUP_HREF} className="pb main lg w-apply">
                  <span className="pb-t">申し込む（7日間無料）</span>
                  <i className="pb-a" aria-hidden>
                    →
                  </i>
                </Link>
              </>
            ) : (
              <>
                <h3>有料版は、受付準備中</h3>
                <p>新規のお申し込みは準備中です。</p>
                <div id="notify" className="wl" style={{ marginTop: 16 }}>
                  <WaitlistForm source="price" />
                </div>
              </>
            )}
            <div className="w-shiryo">
              <span>
                {open
                  ? "申し込む前に、中身を確かめたい方は資料を。"
                  : "受付開始のお知らせとは別に、先に中身を確かめたい方は資料を。"}
              </span>
              <ShiryoBtn place="price" />
            </div>
            <div className="terms">
              <span>
                {open
                  ? "記事の体験・ホームページの点検"
                  : "いまの無料体験・点検・案内の登録"}
                ：カード不要、<span className="nw">料金はかかりません</span>
              </span>
              <b style={{ marginTop: 6 }}>
                {open
                  ? "申し込む場合の条件"
                  : "有料版の受付開始後：申し込むときの条件"}
              </b>
              <span>
                <b>無料期間：</b>
                初めての方は、申込日を含め7日間無料（カード登録が必要）。<strong className="ky">7日目までの解約は0円</strong>
              </span>
              <span>
                <b>課金と更新：</b>
                8日目から、申し込んだ時点の月額で毎月自動更新（通常は税込55,000円
                {open && launchOfferShown()
                  ? "。先着の値段で申し込んだ方は、その値段のまま"
                  : ""}
                。前日にメールでお知らせ）
              </span>
              <span>
                <b>解約：</b>
                <strong className="ky">マイページからいつでも。</strong>更新日の前までに解約すれば次の請求はなく、期間の終わりまで使えます
                <span className="nw">（日割りの返金はありません）</span>
              </span>
            </div>
          </div>
        </div>
        <div id="try" className="toolp" ref={tryRef}>
          <h3 className="try-h">
            <span className="tp-tag">いまできること</span>無料で試せる道具
          </h3>
          <p className="pick">
            まずは記事を試す。いまのホームページが気になる方は点検を。
          </p>
          <div
            className="tabs"
            role="tablist"
            aria-label="無料の道具"
            style={{ marginTop: 8 }}
          >
            <button
              type="button"
              className="tab"
              role="tab"
              aria-selected={tool === "write"}
              aria-controls="p-write"
              onClick={() => setTool("write")}
            >
              記事の書き出し
            </button>
            <button
              type="button"
              className="tab"
              role="tab"
              aria-selected={tool === "check"}
              aria-controls="p-check"
              onClick={() => setTool("check")}
            >
              ホームページ点検
            </button>
          </div>
          <div
            className="panel"
            id="p-write"
            role="tabpanel"
            hidden={tool !== "write"}
          >
            <WriteTool />
          </div>
          <div
            className="panel"
            id="p-check"
            role="tabpanel"
            hidden={tool !== "check"}
          >
            <CheckTool />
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
          <li>質問に1つ答える（声でも）</li>
          <li>社名・地域・仕事を入れる</li>
          <li>AIがその場で書く</li>
        </ol>
        <TryBtn />
        <p className="note">
          登録なし・無料。答えた文章は保存しません（文字数と回数だけ数えます）。
        </p>
      </div>
      <div className="out">
        <div className="ex">
          <small>できあがりの見本（架空の会社）</small>
          <h3>厚さ1mmのステンレスで、溶接のゆがみを抑える工夫</h3>
          <p>
            架空の金属加工会社の例です。薄い板を自社の治具で押さえてから溶接し、試作は1個から20個まで受けています。
          </p>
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
        ...searchBots.map((b) => ({
          k: b.label,
          v: b.allowed ? "断る指定は見つかりません" : "読み取りを断る指定あり",
          ok: b.allowed,
        })),
        {
          k: "検索から隠す設定（noindex）",
          v: result.noindex ? "付いています" : "なし",
          ok: !result.noindex,
        },
        {
          k: "ページの一覧（sitemap.xml・AIや検索の目次）",
          v: result.sitemap ? "あります" : "見つかりません",
          ok: result.sitemap,
        },
      ]
    : [];

  useEffect(() => {
    if (!result) return;
    if (still) {
      const t = setTimeout(() => setShown(99), 0);
      return () => clearTimeout(t);
    }
    const timers = Array.from({ length: 10 }, (_, i) =>
      setTimeout(() => setShown(i + 1), 260 * (i + 1)),
    );
    return () => timers.forEach(clearTimeout);
  }, [result, still]);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim())
      return setError(
        "ホームページのURLを入れてください（例：https://www.example.co.jp）",
      );
    setBusy(true);
    setError(null);
    setResult(null);
    setShown(0);
    setCopied(false);
    try {
      const res = await fetch("/api/site-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteUrl: url, website }),
      });
      const data = (await res.json().catch(() => null)) as {
        result?: AiReadableResult;
        message?: string;
      } | null;
      if (res.ok && data?.result) setResult(data.result);
      else
        setError(
          data?.message ??
            "調べられませんでした。少し待ってからもう一度お試しください",
        );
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
          <p className="note" style={{ margin: "0 0 6px" }}>
            例：example.co.jp（https:// はなくても大丈夫）
          </p>
          <input
            id="c-url"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="例）https://example.co.jp"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          style={{
            position: "absolute",
            left: -9999,
            width: 1,
            height: 1,
            opacity: 0,
          }}
        />
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "調べています…" : "点検する →"}
        </button>
        <p className="note">
          AI検索などの読み取りを止める設定がないか、その一部を数秒で確認します。点検にAIは使わず、入力したURLは保存しません。
        </p>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
      </form>
      <div className="out" aria-live="polite">
        {!result ? (
          <div className="ph">
            <Navi className="sm" />
            <span>
              {busy
                ? "しおりが、ホームページを見ています…"
                : "URLを入れると、ここに結果が出ます"}
            </span>
          </div>
        ) : (
          <div data-testid="public-check-result">
            <small style={{ color: "var(--mute)" }}>
              点検の結果（{new URL(result.url).hostname}）
            </small>
            {result.isSample && (
              <p className="sample">
                見本（試作の環境なので、実際のサイトは開いていません）
              </p>
            )}
            {result.pageOk && (
              <>
                <p className="sum">
                  確認した{rows.length}項目のうち、読み取りを断る指定などは
                  <b>{rows.filter((r) => !r.ok).length}件</b>
                </p>
                <ul className="checks">
                  {rows
                    .filter((r) => !r.ok)
                    .map((r, i) => (
                      <li
                        key={r.k}
                        className={`${i < shown ? "on" : ""} bad-row`}
                      >
                        <span>{r.k}</span>
                        <span className="warn">{r.v}</span>
                      </li>
                    ))}
                </ul>
                {rows.some((r) => r.ok) && (
                  <details className="okrows">
                    <summary>
                      断る指定などが見つからなかった項目（
                      {rows.filter((r) => r.ok).length}件）
                    </summary>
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
            <p className="note">
              設定の一部を確かめた結果です。直しても、読み取りや紹介を保証するものではありません。
            </p>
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
                <p className="note">
                  英語の意味はわからなくて大丈夫。そのまま送れます。
                </p>
                <pre className="req">{request}</pre>
                <button
                  type="button"
                  className="ghost"
                  style={{ marginTop: 8, fontSize: 14 }}
                  onClick={() =>
                    navigator.clipboard.writeText(request).then(
                      () => setCopied(true),
                      () => setCopied(false),
                    )
                  }
                >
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
                      <span className="nw">記事の書き出しを試す&nbsp;→</span>
                    </Link>
                    <a
                      className="micro"
                      href="#notify"
                      style={{
                        display: "block",
                        marginTop: 10,
                        textDecoration: "underline",
                      }}
                    >
                      有料版の受付開始メールを受け取る&nbsp;↓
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
        <Eyebrow n="05" text="向いている会社・よくある質問" />
        <h2>
          <span className="nw">一人親方〜<b className="hk">30人</b>の</span>
          <span className="nw">製造業へ</span>
        </h2>
        <p className="lead">
          話すことと、最後に確かめることができれば大丈夫です。
        </p>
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
              <summary>
                <IconQ />
                {f.q}
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
          {FAQ.length > 4 && (
            <details className="more">
              <summary>ほかの質問を見る（{FAQ.length - 4}件）</summary>
              {FAQ.slice(4).map((f) => (
                <details key={f.q}>
                  <summary>
                    <IconQ />
                    {f.q}
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </details>
          )}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: faqJsonLd() }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(serviceJsonLd()).replace(/</g, "\\u003c"),
            }}
          />
        </div>
      </Reveal>
    </section>
  );
}

function faqJsonLd() {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  }).replace(/</g, "\\u003c");
}

/* ---------------- A：まずは1問 ---------------- */

/** 案内役のしおり。場面の人物（平塗りの挿絵）と横に並べず、丸い枠と名札で「案内する人」と分かる形で出す（2026-12-29 田村さん） */
function Navi({ className = "" }: { className?: string }) {
  return (
    <span className={`navi ${className}`}>
      <span className="navi-ring">
        <Image
          src="/welcome/navi-shiori.webp"
          alt="AIの案内役のしおり"
          width={209}
          height={262}
        />
      </span>
      <span className="navi-tag">
        AIの案内役<b>しおり</b>
      </span>
    </span>
  );
}

function FinalCall({ onCheck }: { onCheck: () => void }) {
  return (
    <>
      <section className="final">
        <div className="wrap fin-in v2">
          <div>
            <Eyebrow n="06" text="まずは1問" />
            <div className="fin-say">
              <Navi />
              <p className="say maru">
                うまく話せなくても大丈夫。最近の工夫を、ひとつだけ。
              </p>
            </div>
            <h2>
              <span className="nw">まず<b className="hk">1問</b>、</span>
              <span className="nw">声で試してみませんか。</span>
            </h2>
            <div className="fin-cards">
              <BigTry />
              <div className="fcard book">
                <h3>資料で、ゆっくり確かめる</h3>
                <div className="fb-row">
                  <Cover />
                  <p>進め方・料金・御社で行うことを1冊に。</p>
                </div>
                <CtaCap cap={CAP_BOOK}>
                  <ShiryoBtn place="final" />
                </CtaCap>
              </div>
            </div>
            <a className="tlink up" href="#try" onClick={onCheck}>
              ホームページの無料点検を試す
            </a>
            <p className="fin-meta">
              記事の体験は、登録なし・無料。メールアドレスも電話番号もいりません。
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

/**
 * 2027-01-02 田村さん「Backlogに寄せた案」：途中と最後に、同じ形の「試す・資料」の帯をくり返す（スキル saas-lp-kata の3）。
 * 色面は最初の画面の帯と同じ。見出し1行とボタン2つだけ。
 */
function BkBand({ place, title }: { place: string; title: string }) {
  return (
    <section className="bk-cta" aria-label="試す・資料をもらう">
      <div className="wrap">
        <p className="bk-cta-h maru">{title}</p>
        <div className="bk-cta-pair">
          <CtaCap cap={CAP_TRY}>
            <TryBtn />
          </CtaCap>
          <CtaCap cap={CAP_BOOK}>
            <ShiryoBtn place={place} />
          </CtaCap>
        </div>
      </div>
    </section>
  );
}
