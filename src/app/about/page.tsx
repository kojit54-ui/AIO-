import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { COMPANY, EDITORIAL_POLICY, PRICE_LABEL, SALES_STATUS, organizationJsonLd } from "@/lib/about";
import { SERVICE_NAME } from "@/lib/brand";
import { BRAND_ESSENCE, BRAND_GAP, BRAND_LINE } from "@/lib/brandBook";
import { INDEX_ROBOTS, SITE_URL } from "@/lib/publicPages";

export const metadata: Metadata = {
  robots: INDEX_ROBOTS,
  title: `${SERVICE_NAME}について（コンセプト・運営会社・編集方針）`,
  description: `${SERVICE_NAME}のコンセプト「${BRAND_LINE}」、どんな社長のためのサービスか、デザインの考え方、AIと人の役割、記事を書くときの約束、運営する${COMPANY.name}の会社情報です。`,
  alternates: { canonical: "/about" },
};

function jsonLd() {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `${SERVICE_NAME}について`,
    url: `${SITE_URL}/about`,
    inLanguage: "ja",
    mainEntity: organizationJsonLd(),
  }).replace(/</g, "\\u003c");
}

const ROWS: [string, string][] = [
  ["会社名", COMPANY.name],
  ["代表者", COMPANY.representative],
  ["所在地", `〒${COMPANY.postalCode} ${COMPANY.address}`],
  ["電話番号", COMPANY.telephone],
  ["メール", COMPANY.email],
  ["設立", COMPANY.founded],
  ["事業内容", COMPANY.business],
];

/** コンセプトを3語で。聞く→書く→届く */
const CONCEPT = [
  { no: "01", h: "聞く", p: "案内役が、仕事の工夫を一問ずつ聞きます。声でも文字でも。" },
  { no: "02", h: "書く", p: "答えから、AIが記事の下書きに。社長が確かめて直します。" },
  { no: "03", h: "届く", p: "自社のホームページに書きため、頼む人とAIに見つけてもらう。" },
];

/** 想定している読者（ペルソナ）。実在の人物ではない */
const PERSONA = {
  name: "たとえば、こんな社長",
  profile: ["53歳", "金属加工・従業員8人", "2代目"],
  day: [
    { t: "朝", d: "段取りと見積もり" },
    { t: "昼", d: "自分も加工と検査に" },
    { t: "夜", d: "やっと事務仕事" },
  ],
  site: "ホームページは、5年前に作った設備の紹介のまま",
  worry: "新しい取引先を増やしたい。でも、書く時間も、何を書けばいいかもない",
  voice: "「で、こっちは何をすればいいの？」",
};

/** デザインの考え方（テーマ） */
const THEME = {
  title: "仕事の野帳",
  text: "現場で寸法や段取りを書きとめる、あの手帳。飾らず、確かなことだけを、端正に綴じていく。",
  words: ["実物", "聞き書き", "端正", "余白", "誠実"],
  colors: [
    { name: "藍", hex: "#1e4f7c", note: "表紙の色。信頼と落ち着き" },
    { name: "真鍮", hex: "#e9b53b", note: "しおりの金具。小さな目印" },
    { name: "生成り", hex: "#f7f4ec", note: "紙の色。読みやすさ" },
    { name: "墨", hex: "#1f2a33", note: "文字の色。確かさ" },
  ],
};

const ROLES = {
  ai: ["質問を考え、一問ずつ聞く", "答えから下書きを作る", "伝わりやすさを13項目で確認する"],
  people: ["仕事の話をする（社長・担当の方）", "実績・数字・条件が正しいか確かめる", "ホームページに載せるかを決める"],
};

/** AIOえらばれ帳について。コンセプト・想定する社長・テーマ・考え方・約束・運営会社 */
export default function AboutPage() {
  return (
    <main className="pb-16">
      {/* 1. コンセプト */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-12 sm:px-8 md:grid-cols-[1fr_1fr] md:pt-20">
        <div>
          <p className="text-sm font-bold tracking-wider text-indigo">{SERVICE_NAME}について</p>
          <h1 className="mt-4 text-[clamp(32px,5vw,52px)] font-black leading-[1.3] tracking-tight">{BRAND_LINE.split("、").map((part, i, arr) => (<span key={i} className="inline-block">{part}{i < arr.length - 1 ? "、" : ""}</span>))}</h1>
          <p className="mt-5 text-lg font-bold text-indigo">{BRAND_ESSENCE}</p>
          <p className="mt-4 max-w-[30em] leading-[1.9]">腕はいいのに、まだ出会っていない人には見えていない。その仕事の工夫を、社長の話から記事にして、自社のホームページに書きためるサービスです。</p>
        </div>
        <figure className="m-0">
          <Image src="/welcome/kv-office.webp" alt="町工場の事務所の打ち合わせ机で、作業着の社長が削った部品を手に笑いながら話し、聞き手も笑っている（写真はイメージ）" width={2000} height={1342} className="h-auto w-full rounded-md border border-sumi/15" sizes="(max-width: 768px) 100vw, 560px" priority />
          <figcaption className="mt-2 text-right text-xs text-muted">写真はイメージです</figcaption>
        </figure>
      </section>

      <section className="border-y border-sumi/15 bg-white" aria-labelledby="concept">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <h2 id="concept" className="text-sm font-bold tracking-wider text-indigo">コンセプト</h2>
          <p className="mt-3 text-2xl font-black leading-snug sm:text-3xl">聞く。書く。届く。</p>
          <ol className="mt-8 grid gap-px overflow-hidden rounded-md border border-sumi/15 bg-sumi/15 md:grid-cols-3">
            {CONCEPT.map((c) => (
              <li key={c.no} className="bg-paper p-6">
                <span className="font-[family-name:var(--font-barlow)] text-3xl font-bold text-indigo">{c.no}</span>
                <b className="mt-2 block text-xl">{c.h}</b>
                <p className="mt-2 text-sm leading-relaxed">{c.p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 2. ペルソナ */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8" aria-labelledby="persona">
        <h2 id="persona" className="text-sm font-bold tracking-wider text-indigo">こんな社長のために</h2>
        <p className="mt-3 text-2xl font-black leading-snug sm:text-3xl">製造業の、<span className="inline-block">一人親方から</span><span className="inline-block">30人くらいまで。</span></p>
        <div className="mt-8 grid gap-6 rounded-md border border-sumi/20 bg-white p-6 md:grid-cols-[1fr_1.3fr] md:p-8">
          <div>
            <b className="text-lg">{PERSONA.name}</b>
            <ul className="mt-3 flex flex-wrap gap-2">
              {PERSONA.profile.map((p) => (
                <li key={p} className="rounded border border-sumi/20 px-2.5 py-1 text-sm font-bold">{p}</li>
              ))}
            </ul>
            <ol className="mt-6 grid gap-0 border-l-2 border-indigo pl-4">
              {PERSONA.day.map((d) => (
                <li key={d.t} className="py-1.5 text-sm">
                  <b className="mr-3 inline-block w-6 text-indigo">{d.t}</b>
                  {d.d}
                </li>
              ))}
            </ol>
          </div>
          <dl className="grid content-start gap-4 text-sm">
            <div>
              <dt className="font-bold text-muted">ホームページ</dt>
              <dd className="mt-1 text-base font-bold">{PERSONA.site}</dd>
            </div>
            <div>
              <dt className="font-bold text-muted">困っていること</dt>
              <dd className="mt-1 text-base font-bold">{PERSONA.worry}</dd>
            </div>
            <div>
              <dt className="font-bold text-muted">口ぐせ</dt>
              <dd className="mt-1 text-base font-bold text-indigo">{PERSONA.voice}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-3 text-xs text-muted">想定している社長の姿です。実在の人物・お客様ではありません。</p>
      </section>

      {/* 3. 発注者とAIが探しているもの */}
      <section className="border-y border-sumi/15 bg-white" aria-labelledby="gap">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <h2 id="gap" className="text-sm font-bold tracking-wider text-indigo">考え方</h2>
          <p className="mt-3 text-2xl font-black leading-snug sm:text-3xl">頼む人が知りたいのは、設備の一覧より、仕事の中身。</p>
          <div className="mt-8 grid gap-6 md:grid-cols-[1fr_auto_1.4fr] md:items-center">
            <div className="rounded-md border border-dashed border-sumi/30 p-5">
              <b className="text-sm text-muted">よくある紹介文</b>
              <ul className="mt-3 flex flex-wrap gap-2">
                {BRAND_GAP.common.map((c) => (
                  <li key={c} className="rounded border border-sumi/20 px-2.5 py-1 text-sm text-muted">{c}</li>
                ))}
              </ul>
            </div>
            <span className="text-center text-2xl font-black text-indigo" aria-hidden>→</span>
            <ul className="grid gap-3">
              {BRAND_GAP.wanted.map((w) => (
                <li key={w.q} className="rounded-md border border-sumi/20 bg-paper p-4">
                  <b className="block text-sm">{w.q}</b>
                  <span className="mt-1 block text-sm text-muted">{w.a}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-6 max-w-[40em] text-sm leading-relaxed">AIが発注先の候補を探すときも、手がかりになるのは具体的な中身です。ただし、AIに紹介されることや、相談が増えることは約束できません。最後に決めるのは人です。</p>
        </div>
      </section>

      <figure className="m-0">
        <Image src="/welcome/hands-block.webp" alt="職人が、削り出したアルミの部品を手に取り、角の仕上がりを指で確かめている（写真はイメージ）" width={1400} height={940} className="block h-[220px] w-full object-cover object-[62%_50%] sm:h-[340px]" sizes="100vw" />
      </figure>

      {/* 4. AIと人の役割 */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8" aria-labelledby="roles">
        <h2 id="roles" className="text-sm font-bold tracking-wider text-indigo">AIと人の役割</h2>
        <p className="mt-3 text-2xl font-black leading-snug sm:text-3xl">書くのはAI。確かめて出すのは、社長。</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-md border border-sumi/20 bg-white p-6">
            <b className="text-indigo">AIに任せること</b>
            <ul className="mt-3 grid gap-2 text-sm">
              {ROLES.ai.map((r) => (
                <li key={r} className="border-b border-sumi/10 pb-2">{r}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-md border-2 border-indigo bg-white p-6">
            <b className="text-indigo">人がすること</b>
            <ul className="mt-3 grid gap-2 text-sm">
              {ROLES.people.map((r) => (
                <li key={r} className="border-b border-sumi/10 pb-2">{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5. テーマ */}
      <section className="border-y border-sumi/15 bg-white" aria-labelledby="theme">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <h2 id="theme" className="text-sm font-bold tracking-wider text-indigo">テーマ</h2>
          <p className="mt-3 text-2xl font-black leading-snug sm:text-3xl">{THEME.title}</p>
          <p className="mt-3 max-w-[36em] leading-relaxed">{THEME.text}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {THEME.words.map((w) => (
              <li key={w} className="rounded border border-sumi/25 px-3 py-1.5 text-sm font-bold">{w}</li>
            ))}
          </ul>
          <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {THEME.colors.map((c) => (
              <li key={c.name}>
                <span className="block h-16 rounded-md border border-sumi/15" style={{ background: c.hex }} />
                <b className="mt-2 block text-sm">{c.name}</b>
                <span className="block text-xs text-muted">{c.note}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm">
            ロゴや名前の由来は<Link href="/brand" className="font-bold text-indigo underline underline-offset-4">えらばれ帳が大切にしていること</Link>へ。
          </p>
        </div>
      </section>

      {/* 6. 約束（編集方針） */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8" aria-labelledby="policy">
        <h2 id="policy" className="text-sm font-bold tracking-wider text-indigo">編集方針</h2>
        <p className="mt-3 text-2xl font-black leading-snug sm:text-3xl">記事を書くときの、6つの約束。</p>
        <ol className="mt-8 grid gap-px overflow-hidden rounded-md border border-sumi/15 bg-sumi/15 md:grid-cols-2">
          {EDITORIAL_POLICY.map((p, i) => (
            <li key={p.h} className="bg-paper">
              <details className="group p-5">
                <summary className="grid cursor-pointer list-none grid-cols-[2.5rem_1fr_auto] items-center gap-3">
                  <span className="font-[family-name:var(--font-barlow)] text-2xl font-bold text-indigo">{String(i + 1).padStart(2, "0")}</span>
                  <b className="leading-snug">{p.h}</b>
                  <span className="text-indigo group-open:rotate-45" aria-hidden>＋</span>
                </summary>
                <p className="mt-2 pl-[3.25rem] text-sm leading-relaxed text-muted">{p.text}</p>
              </details>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm leading-relaxed">
          記事に誤りを見つけたときは、{COMPANY.email} までお知らせください。確かめて、直します。
          <Link href="/column" className="ml-2 font-bold text-indigo underline underline-offset-4">AIOの読みものを見る</Link>
        </p>
      </section>

      {/* 7. 運営会社 */}
      <section className="border-y border-sumi/15 bg-white" aria-labelledby="company">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:px-8 md:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 id="company" className="text-sm font-bold tracking-wider text-indigo">運営会社</h2>
            <p className="mt-3 text-2xl font-black leading-snug sm:text-3xl">日本橋で、<span className="inline-block">中小企業の話を</span><span className="inline-block">聞いてきました。</span></p>
            <p className="mt-4 text-sm leading-relaxed">
              {COMPANY.founded}に設立し、中小企業への聞き取りを重ねてきた{COMPANY.name}が、{SERVICE_NAME}と、AIOの読みものを運営し、文責を持っています。料金は{PRICE_LABEL}です。{SALES_STATUS}
            </p>
          </div>
          <div>
            <dl className="border-t-2 border-sumi [line-break:strict]">
              {ROWS.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6rem_1fr] gap-3 border-b border-sumi/20 py-3 text-sm sm:grid-cols-[8rem_1fr]">
                  <dt className="font-bold">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm">
              会社のホームページ：
              <a href={COMPANY.url} className="font-bold text-indigo underline underline-offset-4" target="_blank" rel="noopener">
                {COMPANY.url}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* 8. 体験へ */}
      <section className="mx-auto max-w-6xl px-5 pt-14 text-center sm:px-8" aria-labelledby="start">
        <h2 id="start" className="text-2xl font-black leading-snug sm:text-3xl">まずは、あなたの仕事の話を1問だけ。</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/try?mode=quick" className="inline-flex min-h-[52px] items-center rounded-md bg-brand hover:bg-brand-dark px-7 font-bold text-white">
            1問答えて、記事の書き出しを見る →
          </Link>
          <Link href="/welcome#try" className="inline-flex min-h-[52px] items-center rounded-md border border-indigo px-7 font-bold text-indigo">
            ホームページを無料点検
          </Link>
        </div>
        <p className="mt-3 text-sm text-muted">登録なし・無料</p>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd() }} />
    </main>
  );
}
