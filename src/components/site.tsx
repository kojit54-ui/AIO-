"use client";

// ログインしなくても見られるページ（入口・読みもの・しおりの自己紹介）の、上のメニューと下の案内。
// 2026-11-07 田村さん「LPと付随するページを充実していきたい」。どのページからも、ほかのページへ1回で行けるようにする。

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LegalLinks } from "@/components/LegalLinks";
import { Logo } from "@/components/landing";
import { SERVICE_OPERATOR } from "@/lib/brand";
import { BRAND_LINE } from "@/lib/brandBook";
import { TRY_HREF } from "@/lib/signup";
import { useStore } from "@/mock/store";

/** 上のメニュー。スマホでは2段目に小さく並べる */
const NAV = [
  { href: "/welcome#how", label: "使い方", short: "使い方" },
  { href: "/welcome#faq", label: "よくある質問", short: "質問" },
  { href: "/column", label: "AIOの読みもの", short: "読みもの" },
  { href: "/shiori", label: "しおりって？", short: "しおり" },
  { href: "/about", label: "えらばれ帳について", short: "運営" },
];

/** ログイン中なら「続きから」、まだなら「ログイン」 */
export function useStartLink() {
  const { ready, user } = useStore();
  const signedIn = ready && !!user;
  const href = signedIn ? (user?.role === "coach" ? "/coach" : "/") : "/login";
  return { signedIn, href };
}

/** shiryoFrom を渡したページ（入口ページ）だけ、上の帯に「資料をもらう」を出す。数えるため from を付けて /shiryo へ。
 *  「資料をもらう」「無料で試す」は同じ幅・同じ高さ・同じ枠の太さ（2026-12-27 ボタンを揃える。入口ページ下の固定帯と同じ言葉） */
export function SiteHeader({ shiryoFrom }: { shiryoFrom?: string } = {}) {
  const { signedIn, href } = useStartLink();
  const pathname = usePathname();
  const current = (h: string) => !h.includes("#") && (pathname === h || pathname.startsWith(`${h}/`));
  return (
    <header className={`${shiryoFrom ? "relative md:sticky" : "sticky"} top-0 z-30 border-b border-[#e4e0d6] bg-white/92 backdrop-blur`}>
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <div className={shiryoFrom ? "[&_img]:h-8 sm:[&_img]:h-10" : undefined}>
          <Logo />
        </div>
        <nav aria-label="ページの案内" className="hidden items-center gap-7 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={current(n.href) ? "page" : undefined} className={`text-[13.5px] font-bold tracking-wide underline-offset-[6px] hover:underline ${current(n.href) ? "text-indigo underline" : "text-sumi/80"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {shiryoFrom && (
            <Link href={`/shiryo?from=${shiryoFrom}`} className="inline-flex min-h-10 min-w-[6.5rem] items-center justify-center whitespace-nowrap rounded-full border-2 border-[#2f6fdb] bg-white px-1.5 text-[13px] font-bold text-[#2f6fdb] shadow-[0_3px_0_#c3d4f1] transition-colors hover:bg-[#eef3f9] sm:min-w-[8.5rem] sm:px-4 sm:text-sm">
              資料をもらう
              <span aria-hidden className="ml-1 inline-grid size-4 place-items-center rounded-full bg-[#2f6fdb] text-[10px] font-black text-white sm:ml-1.5 sm:size-[18px]">→</span>
            </Link>
          )}
          {shiryoFrom ? (
            <>
              <Link href={TRY_HREF} className="inline-flex min-h-10 min-w-[6.5rem] items-center justify-center whitespace-nowrap rounded-full border-2 border-[#2f6fdb] bg-[#2f6fdb] px-1.5 text-[13px] font-bold text-white shadow-[0_3px_0_#1d4fae] transition-colors hover:bg-[#2258b8] sm:min-w-[8.5rem] sm:px-4 sm:text-sm">
                無料で試す
                <span aria-hidden className="ml-1 inline-grid size-4 place-items-center rounded-full bg-white text-[10px] font-black text-[#2f6fdb] sm:ml-1.5 sm:size-[18px]">→</span>
              </Link>
              <Link href={href} className="hidden whitespace-nowrap px-1 text-[13px] font-bold text-sumi/80 underline underline-offset-4 md:inline">
                {signedIn ? "続きから" : "ログイン"}
              </Link>
            </>
          ) : (
            <Link href={href} className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full bg-brand px-5 text-sm font-bold tracking-wide text-white transition-colors hover:bg-brand-dark">
              {signedIn ? "続きから" : "ログイン"}
            </Link>
          )}
        </div>
      </div>
      <nav aria-label="ページの案内" className={`mx-auto max-w-[1200px] justify-around gap-1 px-2 pb-2 md:hidden ${shiryoFrom ? "hidden" : "flex"}`}>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`whitespace-nowrap rounded-full py-1 font-bold ${shiryoFrom ? "px-1.5 text-[13.5px]" : "px-2.5 text-sm"} ${current(n.href) ? "bg-[#eef3f9] text-indigo" : "text-sumi/80"}`}>
            {n.short}
          </Link>
        ))}
        {shiryoFrom && (
          <Link href={href} className="whitespace-nowrap rounded-full px-1.5 py-1 text-[13.5px] font-bold text-sumi/80 underline underline-offset-4">
            {signedIn ? "続きから" : "ログイン"}
          </Link>
        )}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[#e4e0d6] bg-white">
      <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-12 sm:grid-cols-[1.4fr_1fr_1fr] sm:px-8">
        <div className="space-y-2">
          <Logo />
          <p className="text-sm text-muted">{BRAND_LINE}</p>
          <p className="text-sm text-muted">運営：{SERVICE_OPERATOR}</p>
        </div>
        <FooterList
          title="サービス"
          links={[
            { href: "/welcome", label: "サービスのご紹介" },
            { href: "/aio-taisaku", label: "製造業向けのAIO対策" },
            { href: TRY_HREF, label: "登録せずに試す" },
            { href: "/shiori", label: "案内役「しおり」の自己紹介" },
            { href: "/login", label: "ログイン" },
          ]}
        />
        <FooterList
          title="読みもの"
          links={[
            { href: "/column", label: "AIOの読みもの" },
            { href: "/welcome#faq", label: "よくある質問" },
            { href: "/about", label: "えらばれ帳について（考え方・運営）" },
            { href: "/brand", label: "えらばれ帳が大切にしていること" },
          ]}
        />
      </div>
      <div className="border-t border-line px-4 py-4 text-center text-sm text-muted">
        <LegalLinks className="mb-1" />
        <p>© {SERVICE_OPERATOR}</p>
      </div>
    </footer>
  );
}

function FooterList({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="mb-2 text-sm font-black text-indigo">{title}</p>
      <ul className="space-y-1.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="font-bold text-ink underline-offset-4 hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
