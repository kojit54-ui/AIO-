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
          <Hero heroRef={heroRef} signedIn={signedIn} href={href} />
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

function Hero({ heroRef, signedIn, href }: { heroRef: React.RefObject<HTMLElement | null>; signedIn: boolean; href: string }) {
  // 2026-12-23 田村さん「文字のポイントの差がなく、どれを読ませるか初見で分からない。根本から見直す」→ 3者で合意：
  // 最初の画面は 札（小）→ 大見出し（依頼主の言葉）→ 何のサービスかの一言 → ボタン の4つだけ。文字は5段（docs/DECISIONS.md 2026-12-23）
  return (
    <section className="hero3 h5" ref={heroRef}>
      <div className="wrap hero3-in">
        <div className="hero-tx">
          <p className="h5-tag">
            <b>製造業の社長へ</b>
            <span className="nw">売上減・価格転嫁・紹介頼みで、お悩みなら</span>
          </p>
          <h1>
            <span className="nw">ホームページから、</span>
            <br />
            <span className="nw">しっかり問い合わせが</span>
            <br />
            <span className="nw">入ったら、最高ですよね。</span>
          </h1>
          <p className="h5-lead">
            <span className="nw">案内役しおりに、声で答えるだけ。</span>
            <span className="nw">技術記事の下書きができます。</span>
          </p>
          <div className="ctas">
            <div className="pair">
              <Link className="btn big" href={TRY_HREF}>
                <span className="nw">1問答えて、</span>
                <span className="nw">記事の書き出しを見る</span>
                <i className="arw" aria-hidden>→</i>
              </Link>
              <ShiryoBtn place="hero" />
            </div>
            <p className="h5-under">登録なし・無料。声で答えてもOK。</p>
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
  );
}

// 2026-12-20 田村さん「ホームページからしっかり問い合わせが入ったら最高ですよね。最近売上が減ってきた、価格転嫁しづらくて利益が減ってきた…など悩みをいくつか。PASONAで。読ませる文字は大きく」
const FUTURE_MAIL = "記事を読みました。20個の試作、相談できますか？";

/** 目指す毎日の一場面：現場にいるあいだに、スマホに相談が届く（架空の例。約束しない） */
function FutureScene() {
  return (
    <figure className="future f1" aria-label="目指す姿のイメージ：社長が現場にいるあいだに、ホームページの記事を読んだ発注する人から相談が届く（架空の例）">
      <div className="phone" aria-hidden>
        <div className="ph-top">
          <b>新しい相談</b>
          <span>ホームページから</span>
        </div>
        <ul>
          <li className="on">
            <span className="ic"><IconMail /></span>
            <span className="m">{FUTURE_MAIL}</span>
            <time>10:12</time>
          </li>
        </ul>
      </div>
      <div className="fu-shi">
        <Image className="cut" src="/guide/shiori-cheer.webp" alt="案内役のしおり" width={239} height={400} priority />
      </div>
      <figcaption>目指す姿のイメージです（架空の例）。<span className="nw">紹介や相談の数は約束しません。</span></figcaption>
    </figure>
  );
}

function IconMic() {
  return (
    <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" /></svg>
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
function Problem() {
  return (
    <section className="s white" id="problem">
      <Reveal>
        <Eyebrow n="01" text="いま起きていること" />
        <h2>
          <span className="nw">腕はいいのに、</span>
          <span className="nw">ホームページは</span>
          <span className="nw">設備一覧だけ。</span>
        </h2>
        <p className="lead">
          <span className="nw">設備の名前だけでは、</span>
          <span className="nw">頼める仕事が伝わりません。</span>
        </p>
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
          <small className="eqnote">目指す姿のイメージ（架空の例）です。相談を約束するものではありません。</small>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------------- A：わかります ---------------- */

function Affinity() {
  return (
    <section className="s split" id="affinity">
      <figure className="sph">
        <Image src="/welcome/kv-office.webp" alt="町工場の事務所の打ち合わせ机で、作業着の社長が削った部品を手に笑いながら話し、聞き手も笑っている。ガラスの向こうに工作機械（写真はイメージ）" fill sizes="(max-width: 900px) 100vw, 50vw" />
      </figure>
      <Reveal className="stx">
        <Eyebrow n="02" text="わかります" />
        <h2>
          <span className="nw">現場に出ながら、</span>
          <span className="nw">記事は書けません。</span>
        </h2>
        <p className="lead">だから、しおりが聞きます。書かなくて大丈夫です。</p>
        <div className="talk1">
          <p className="boss">
            <span className="who" aria-hidden><IconPerson /></span>
            <span className="b maru">
              <small>社長</small>「特別なことは、何もしてないよ」
            </span>
          </p>
          <p className="shi">
            <span className="b maru">
              <small>しおり</small>その「いつもの段取り」こそ、発注する人が知りたいことです
            </span>
            <Image src="/guide/shiori-idea.webp" alt="" width={209} height={400} />
          </p>
          <p className="note">やりとりはイメージです。</p>
        </div>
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
            <span className="nw">声で答えて、</span>
            <span className="nw">技術記事の下書きに。</span>
          </h2>
          <p className="lead">
            <span className="nw">AI検索にも、人にも伝わる形に。</span>
            <span className="nw">確かめて載せるのは御社です。</span>
          </p>
          <ol className="steps-s">
            <li>
              <span className="sn">1</span>
              <h3>答える</h3>
              <div className="qa">
                <p className="qq maru">何個から受けていますか？</p>
                <p className="qr">
                  <span className="mic"><IconMic /></span>
                  <span className="wave"><i /><i /><i /><i /><i /><i /><i /></span>
                </p>
              </div>
              <p>しおりが1問ずつ聞きます。声でも文字でも。</p>
              <p className="who-does"><span className="rd"><span className="role">社長・担当者</span>答える</span></p>
            </li>
            <li>
              <span className="sn">2</span>
              <h3>下書きになる</h3>
              <div className="draft">
                <small>記事の書き出し（見本）</small>
                厚さ1mmのステンレスで、溶接のゆがみを抑える工夫
              </div>
              <p>AIが下書きし、{CHECKS}項目で伝わりやすさを確かめます。</p>
              <p className="who-does"><span className="rd"><span className="role ai">AI</span>下書き・確認</span></p>
            </li>
            <li>
              <span className="sn">3</span>
              <h3>確かめて載せる</h3>
              <div className="doc">
                <b />
                <i />
                <i />
                <i className="s" />
              </div>
              <p>事実を御社で確かめ、ホームページへ。載せ方は手順でご案内します。</p>
              <p className="who-does"><span className="rd"><span className="role">社長・担当者</span>確かめて掲載</span></p>
            </li>
          </ol>
        </Reveal>
      </section>

      <section className="s dark" id="proof">
        <Reveal>
          <h3 className="pr-h"><span className="nw">製造業の</span><span className="nw">「何を聞くか」が、</span><span className="nw">そろっています。</span></h3>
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

function Offer({ tool, setTool, tryRef }: { tool: Tool; setTool: (t: Tool) => void; tryRef: React.RefObject<HTMLDivElement | null> }) {
  const open = isSignupOpen();
  return (
    <section className="s" id="price">
      <Reveal>
        <Eyebrow n="04" text="ご提案と料金" />
        <h2>料金と、任せること・御社で行うこと</h2>
        <p className="lead">
          <span className="nw">月額55,000円（税込）。</span>
          <span className="nw">記事は{ARTICLES_PER_MONTH_LABEL}。</span>
          <span className="nw">{open ? "7日間の無料お試しから始められます。" : "有料版は受付準備中です。"}</span>
        </p>
        <div className="steps3" aria-label="お申し込みまでの流れ">
          <h3 className="st-h">お申し込みまでの流れ</h3>
          <p className="st-sub">いまできる2つは、どちらからでも、片方だけでも大丈夫です。</p>
          <ol>
            <li>
              <span className="st-n">いま、できること</span>
              <b>無料で試す</b>
              <span>1問答えて、記事の書き出しを見る。登録なし・メール不要</span>
              <Link className="st-go" href={TRY_HREF}>記事の書き出しを試す</Link>
            </li>
            <li>
              <span className="st-n">いま、できること（希望する方だけ）</span>
              <b>資料で確かめる</b>
              <span>進め方や料金を、資料でゆっくり。メールでお届けします</span>
              <Link className="st-go" href={shiryoHref("steps")}>資料をもらう</Link>
            </li>
            <li className="later">
              <span className="st-n">{open ? "そのあと" : "ここからは受付開始後"}</span>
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
            <p className="note excl"><b>含まれないこと：</b>対面の聞き取り、ホームページの技術的な直し、自動での掲載、外部サイトへの投稿や、ほかのサイトからリンクを貼ってもらう施策は含みません。</p>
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
        <div id="try" ref={tryRef}>
          <h3 className="try-h">いま、無料で試せること</h3>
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
        <h2>一人親方〜30人の製造業へ</h2>
        <p className="lead">話すことと、最後に確かめることができれば大丈夫です。</p>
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
    <section className="final">
      <div className="wrap fin-in">
        <div>
        <Eyebrow n="06" text="まずは1問" />
        <div className="fin-say">
          <Image src="/guide/shiori-cheer.webp" alt="案内役のしおり" width={239} height={400} />
          <p className="say maru">うまく話せなくても大丈夫。最近の工夫を、ひとつだけ。</p>
        </div>
        <h2>
          <span className="nw">まず1問、</span>
          <span className="nw">声で試してみませんか。</span>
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
