import type { Metadata } from "next";
import Link from "next/link";
import { SERVICE_NAME } from "@/lib/brand";
import { AIO_INCLUDES, AIO_STEPS, AIO_TAISAKU_FAQ, AIO_TAISAKU_PATH, AIO_TAISAKU_SUMMARY, AIO_WAYS } from "@/lib/aioTaisaku";
import { serviceJsonLd } from "@/lib/about";
import { LAUNCH_OFFER_CONDITION, LAUNCH_OFFER_SUMMARY, LAUNCH_OFFER_TITLE, launchOfferShown } from "@/lib/billing/launchOffer";
import { INDEX_ROBOTS, SITE_URL } from "@/lib/publicPages";
import { SIGNUP_HREF, TRY_HREF, isSignupOpen } from "@/lib/signup";

export const metadata: Metadata = {
  robots: INDEX_ROBOTS,
  title: `製造業向けのAIO対策サービス（町工場・中小製造業のAI検索対策）｜${SERVICE_NAME}`,
  description: AIO_TAISAKU_SUMMARY,
  alternates: { canonical: AIO_TAISAKU_PATH },
};

function jsonLd() {
  return JSON.stringify([
    { ...serviceJsonLd(), url: `${SITE_URL}${AIO_TAISAKU_PATH}` },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: AIO_TAISAKU_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SERVICE_NAME, item: `${SITE_URL}/welcome` },
        { "@type": "ListItem", position: 2, name: "製造業向けのAIO対策サービス", item: `${SITE_URL}${AIO_TAISAKU_PATH}` },
      ],
    },
  ]).replace(/</g, "\\u003c");
}

const btn = "inline-flex min-h-12 items-center justify-center rounded-full px-6 font-bold";

/** 製造業向けのAIO対策サービス。検索やAIで探す人に、何のサービスかを短い文で伝えるページ */
export default function AioTaisakuPage() {
  const open = isSignupOpen();
  return (
    <main className="pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd() }} />
      <section className="mx-auto max-w-4xl px-5 pb-10 pt-12 sm:px-8 md:pt-16">
        <p className="text-sm font-bold tracking-wider text-indigo">町工場・中小製造業のAI検索対策</p>
        <h1 className="mt-3 text-[clamp(30px,5vw,46px)] font-black leading-[1.3] tracking-tight">製造業向けの<span className="inline-block">AIO対策サービス</span></h1>
        <p className="mt-5 max-w-[38em] text-lg leading-[1.9]">{AIO_TAISAKU_SUMMARY}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href={TRY_HREF} className={`${btn} bg-[#2f6fdb] text-white hover:bg-[#2258b8]`}>
            登録なしで、記事の書き出しを試す
          </Link>
          <Link href="/shiryo?from=aio-taisaku" className={`${btn} border-2 border-[#2f6fdb] bg-white text-[#2f6fdb]`}>
            資料をもらう（無料）
          </Link>
        </div>
      </section>

      <section className="border-y border-sumi/15 bg-white" aria-labelledby="steps">
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
          <h2 id="steps" className="text-2xl font-black leading-snug sm:text-3xl">製造業のAIO対策で、やること</h2>
          <p className="mt-3 leading-[1.9]">AIO対策は、お客様がAIに相談したとき、答えの中で御社を紹介してもらえるよう、ホームページの中身を整えることです。製造業では、次の3つを続けます。</p>
          <ol className="mt-6 grid gap-px overflow-hidden rounded-md border border-sumi/15 bg-sumi/15 md:grid-cols-3">
            {AIO_STEPS.map((s, i) => (
              <li key={s.h} className="bg-paper p-6">
                <span className="font-[family-name:var(--font-barlow)] text-3xl font-bold text-indigo">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-black">{s.h}</h3>
                <p className="mt-2 text-sm leading-relaxed">{s.p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8" aria-labelledby="includes">
        <h2 id="includes" className="text-2xl font-black leading-snug sm:text-3xl">{SERVICE_NAME}でできること</h2>
        <ul className="mt-5 grid gap-2 leading-relaxed">
          {AIO_INCLUDES.map((t) => (
            <li key={t} className="border-l-4 border-indigo bg-white px-4 py-3">{t}</li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-muted">社長がやるのは、質問に答えること、実績や数字が正しいかを確かめること、ホームページに載せることです。対面の聞き取り、ホームページの技術的な直し、自動での掲載は含まれません。</p>
      </section>

      <section className="border-y border-sumi/15 bg-white" aria-labelledby="ways">
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
          <h2 id="ways" className="text-2xl font-black leading-snug sm:text-3xl">ほかのやり方とのちがい</h2>
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {AIO_WAYS.map((w) => (
              <li key={w.way} className={`rounded-md border p-5 ${w.way === SERVICE_NAME ? "border-2 border-indigo bg-[#eef3f9]" : "border-sumi/20 bg-paper"}`}>
                <h3 className="text-lg font-black">{w.way}</h3>
                <dl className="mt-2 grid gap-1.5 text-sm leading-relaxed">
                  <div><dt className="inline font-bold text-indigo">よいところ：</dt><dd className="inline">{w.good}</dd></div>
                  <div><dt className="inline font-bold text-muted">むずかしいところ：</dt><dd className="inline">{w.hard}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8" aria-labelledby="price">
        <h2 id="price" className="text-2xl font-black leading-snug sm:text-3xl">料金</h2>
        <p className="mt-4 text-lg leading-[1.9]">
          <b>月額55,000円（税込。税抜50,000円）</b>。記事の本数で月額は変わりません。{open ? "はじめての方は、7日間の無料お試しから始められます（申し込みのときにカードを登録します。お試しのあいだに解約すれば0円）。" : "有料版は受付準備中です。"}
        </p>
        {open && launchOfferShown() && (
          <p className="mt-4 rounded-md border-2 border-[#2f6fdb] bg-white p-4 leading-relaxed">
            <b>{LAUNCH_OFFER_TITLE}</b>：{LAUNCH_OFFER_SUMMARY}。{LAUNCH_OFFER_CONDITION}。席が埋まりしだい終わります。
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {open && (
            <Link href={SIGNUP_HREF} className={`${btn} bg-brand text-white hover:bg-brand-dark`}>
              申し込む（7日間無料）
            </Link>
          )}
          <Link href="/welcome#price" className={`${btn} border-2 border-sumi/30 bg-white text-sumi`}>
            料金と条件をくわしく見る
          </Link>
        </div>
      </section>

      <section className="border-t border-sumi/15 bg-white" aria-labelledby="faq">
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
          <h2 id="faq" className="text-2xl font-black leading-snug sm:text-3xl">よくある質問</h2>
          <dl className="mt-6 divide-y divide-sumi/15 border-y border-sumi/15">
            {AIO_TAISAKU_FAQ.map((f) => (
              <div key={f.q} className="py-5">
                <dt className="text-lg font-black">{f.q}</dt>
                <dd className="mt-2 leading-[1.9]">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm">
            AIO対策をもっと知りたい方は、<Link href="/column" className="font-bold text-indigo underline">AIOの読みもの</Link>へ。
          </p>
        </div>
      </section>
    </main>
  );
}
