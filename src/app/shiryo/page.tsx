import type { Metadata } from "next";
import Image from "next/image";
import { SiteFooter, SiteHeader } from "@/components/site";
import { SERVICE_NAME } from "@/lib/brand";
import { LEAD_DOC_PAGES } from "@/lib/leads/mail";
import { INDEX_ROBOTS } from "@/lib/publicPages";
import { ShiryoForm } from "./ShiryoForm";

export const metadata: Metadata = {
  robots: INDEX_ROBOTS,
  title: `サービス資料のご請求（無料）｜${SERVICE_NAME}`,
  description: `${SERVICE_NAME}のサービス資料（PDF・${LEAD_DOC_PAGES}ページ）。AIに相談してから会社を選ぶ時代に、仕事の話に答えるだけで自社ホームページの記事がたまる仕組み、料金、始め方をまとめています。送信するとすぐに読めます。`,
  alternates: { canonical: "/shiryo" },
};

const INSIDE = [
  { no: "01", t: "頼む人の探し方が、どう変わったか", d: "AIに相談してから会社を比べる流れと、ホームページで起きていること" },
  { no: "02", t: "話すだけで、記事がたまる仕組み", d: "聞く・書く・確かめる・載せるの4つの流れと、社長がやること" },
  { no: "03", t: "ほかにない、3つの支え", d: "独自の製造業データベース、AIOのチェック、案内役のしおり" },
  { no: "04", t: "料金と、始めるまで", d: "月額の料金、7日間のお試し、よくある質問" },
];

/** 資料請求のページ。送るとすぐにこの画面で資料が開け、同じものをメールでも送る */
export default function ShiryoPage() {
  return (
    <>
      <SiteHeader />
      <main className="pb-16">
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-12 pt-10 sm:px-8 md:grid-cols-[1.05fr_1fr] md:pt-16">
          <div>
            <p className="text-sm font-bold tracking-wider text-indigo">サービス資料（無料）</p>
            <h1 className="mt-3 text-[clamp(28px,4.4vw,44px)] font-black leading-[1.35] tracking-tight">
              <span className="inline-block">ホームページから、</span>
              <span className="inline-block">相談が来る会社へ。</span>
              <span className="mt-1 block text-[0.62em] leading-snug text-indigo">その道すじを、{LEAD_DOC_PAGES}ページの資料に。</span>
            </h1>
            <p className="mt-4 max-w-[32em] leading-[1.9]">
              AIに相談してから会社を選ぶお客様が増えています。仕事の話に答えるだけで、AIにも頼む人にも伝わる記事が自社のホームページにたまる仕組みを、3分で読める形にまとめました。
            </p>
            <a href="#form" className="btn-primary mt-5 flex min-h-12 w-full items-center justify-center px-5 md:hidden">
              入力して資料を受け取る（1分）
            </a>
            <div className="mt-8 grid items-start gap-6 sm:grid-cols-[180px_1fr]">
              <figure className="m-0 hidden sm:block">
                <Image src="/shiryo/cover.jpg" alt={`${SERVICE_NAME} サービス資料の表紙`} width={1123} height={794} className="h-auto w-full rotate-[-2deg] rounded-sm border border-sumi/20 shadow-[6px_8px_0_rgba(31,42,51,0.12)]" sizes="180px" priority />
              </figure>
              <ol className="grid gap-px overflow-hidden rounded-md border border-sumi/15 bg-sumi/15">
                {INSIDE.map((x) => (
                  <li key={x.no} className="flex gap-3 bg-white px-4 py-3">
                    <span className="w-7 shrink-0 font-[family-name:var(--font-barlow)] text-xl font-bold text-indigo">{x.no}</span>
                    <span>
                      <b className="block text-[15px]">{x.t}</b>
                      <span className="block text-sm text-muted">{x.d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-6 flex items-end gap-3">
              <Image src="/guide/shiori-point.webp" alt="" width={64} height={64} className="h-16 w-16 shrink-0" />
              <p className="relative rounded-2xl rounded-bl-sm border border-sumi/20 bg-white px-4 py-3 font-[family-name:var(--font-maru)] text-sm font-bold leading-relaxed">
                送ったらすぐ、この画面で読めますよ。同じものをメールでもお届けします。
              </p>
            </div>
          </div>
          <div id="form" className="scroll-mt-32">
            <ShiryoForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
