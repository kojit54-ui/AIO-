import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { COMPANY } from "@/lib/about";
import { BRAND_ESSENCE, BRAND_GAP, BRAND_MISSION, BRAND_PHILOSOPHY, BRAND_PROMISE_HEADING, BRAND_PROMISES, BRAND_SAMPLE } from "@/lib/brandBook";
import { SERVICE_NAME } from "@/lib/brand";
import { FAQ } from "@/lib/faq";
import { LEAD_DOC_PAGES } from "@/lib/leads/mail";
import { mfgShowcase } from "@/lib/manufacturing";
import { SITE_URL } from "@/lib/publicPages";

// サービス資料の元（A4横・10ページ）。scripts/shiryo/make-pdf.mjs がこのページを印刷して public/shiryo/aio-erabare-guide.pdf にする。
// 中身を変えたら PDF を作り直す。売上や紹介は約束しない（docs/AIO.md）。「既存のお客様は無料」は書かない。数字は確かめられるものだけ。
// 紙面の組み方は会社案内・報告書の冊子にならう（2026-12-23 田村さんの参考：表紙の大きな色面と折れた角、写真に言葉を重ねる見開き、
// INPUT→OUTCOMEの流れ図、「数字で見る」、インタビューの組み、色の扉ページ、年表）。docs/DECISIONS.md 2026-12-23。

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: `サービス資料｜${SERVICE_NAME}`,
};

export const dynamic = "force-static";

function asOf(): string {
  const [y, m] = new Date().toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric" }).split("/");
  return `${y}年${m}月`;
}

const AI = "#1e4f7c";
const BRASS = "#e9b53b";
const PAPER = "#f7f4ec";
const SUMI = "#1f2a33";
const LINE = "#d8d2c4";
const MUTED = "#5b6570";
const TINT = "#e4ebf2";
const BAND = "#ebe6da";
const HOST = SITE_URL.replace(/^https?:\/\//, "");

const css = `
@page { size: A4 landscape; margin: 0; }
html, body { margin: 0; padding: 0; }
body::before, body::after { display: none !important; }
html, body { background: #dcd7ca; }
.doc { font-feature-settings: "palt"; color: ${SUMI}; }
.doc p, .doc h1, .doc h2, .doc h3, .doc ol, .doc ul, .doc dl, .doc dd { margin: 0; padding: 0; }
.sheet { width: 297mm; height: 210mm; margin: 12px auto; background: ${PAPER}; position: relative; overflow: hidden; box-sizing: border-box; padding: 15mm 18mm 16mm; page-break-after: always; break-after: page; }
.sheet:last-child { page-break-after: auto; break-after: auto; }
@media print { html, body { background: ${PAPER}; } .sheet { margin: 0; height: 209.6mm; } }
.folio { position: absolute; left: 18mm; right: 18mm; bottom: 7mm; display: flex; justify-content: space-between; align-items: center; font-size: 8.5pt; color: ${MUTED}; letter-spacing: .04em; }
.folio b { font-family: var(--font-barlow); font-size: 10pt; color: ${AI}; margin-right: 2mm; }
.en { font-family: var(--font-barlow); font-weight: 700; letter-spacing: .06em; }
.num { font-family: var(--font-barlow); font-weight: 700; color: ${AI}; line-height: 1; }
.h { font-size: 26pt; font-weight: 900; line-height: 1.35; letter-spacing: -.005em; }
.lead { font-size: 13pt; line-height: 1.8; color: #3a4550; }
.t { font-size: 11.5pt; line-height: 1.75; }
.s { font-size: 9.5pt; line-height: 1.65; color: ${MUTED}; }
.pcard { background: #fff; border-radius: 2.5mm; }
.pill { display: block; text-align: center; background: ${BAND}; border-radius: 999px; padding: 1.6mm 0; font-size: 11.5pt; font-weight: 900; color: ${AI}; letter-spacing: .12em; }
.bubble { background: #fff; border: 1px solid #c9c2b1; border-radius: 5mm 5mm 5mm 1mm; padding: 3mm 4.5mm; font-family: var(--font-maru); font-weight: 700; font-size: 11.5pt; line-height: 1.65; }
.chev { position: relative; background: ${AI}; color: #fff; font-weight: 900; text-align: center; padding: 2.6mm 0; clip-path: polygon(0 0, calc(100% - 5mm) 0, 100% 50%, calc(100% - 5mm) 100%, 0 100%, 5mm 50%); }
.chev.first { clip-path: polygon(0 0, calc(100% - 5mm) 0, 100% 50%, calc(100% - 5mm) 100%, 0 100%); }
`;

/* ---------- 部品 ---------- */

function Folio({ n, en }: { n: number; en: string }) {
  return (
    <div className="folio">
      <span>
        <b>{String(n).padStart(2, "0")}</b>
        {SERVICE_NAME} サービス資料
      </span>
      <span className="en" style={{ fontWeight: 600 }}>
        {en}
      </span>
    </div>
  );
}

/** 見出し：色の四角に英語の小見出し＋大見出し（冊子の「環境への取り組み」の組み） */
function Head({ en, ja, title, sub }: { en: string; ja: string; title: ReactNode; sub?: ReactNode }) {
  return (
    <header>
      <p style={{ display: "flex", alignItems: "center", gap: "3mm" }}>
        <span className="en" style={{ background: AI, color: "#fff", fontSize: "9pt", padding: "1mm 2.6mm" }}>
          {en}
        </span>
        <span style={{ fontSize: "11.5pt", fontWeight: 900, color: AI, letterSpacing: ".08em" }}>{ja}</span>
      </p>
      <h2 className="h" style={{ marginTop: "3.5mm" }}>
        {title}
      </h2>
      {sub && (
        <p className="lead" style={{ marginTop: "2.5mm", maxWidth: "210mm" }}>
          {sub}
        </p>
      )}
    </header>
  );
}

function Shiori({ mood, line, size = 26 }: { mood: string; line: string; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: "3mm" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/guide/shiori-${mood}.webp`} alt="" style={{ width: `${size}mm`, height: `${size}mm`, objectFit: "contain", flexShrink: 0 }} />
      <div>
        <div className="bubble">{line}</div>
        <p className="s" style={{ fontSize: "8pt", marginTop: "1mm" }}>
          しおり（AIOの案内役）
        </p>
      </div>
    </div>
  );
}

/** 線の絵記号（丸の中に置く）。AIの記号やキラキラは使わない */
function Icon({ name, size = 9 }: { name: "talk" | "doc" | "check" | "book" | "calendar" | "mic" | "yen" | "list" | "search" | "mail" | "stamp" | "bell"; size?: number }) {
  const p: Record<string, ReactNode> = {
    talk: <path d="M4 5h16v10H9l-5 4z" />,
    doc: (
      <>
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M9 11h7M9 15h7M9 7h4" />
      </>
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M8 12.5l3 3 5-6" />
      </>
    ),
    book: (
      <>
        <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
        <path d="M5 17a3 3 0 0 1 3-3h11" />
      </>
    ),
    calendar: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="1.5" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </>
    ),
    mic: (
      <>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M6 11a6 6 0 0 0 12 0M12 17v4" />
      </>
    ),
    yen: <path d="M7 4l5 7 5-7M12 11v9M8 13h8M8 16.5h8" />,
    list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="M15 15l5 5" />
      </>
    ),
    mail: (
      <>
        <rect x="3.5" y="6" width="17" height="12" rx="1" />
        <path d="M4 7l8 6 8-6" />
      </>
    ),
    stamp: (
      <>
        <circle cx="12" cy="9" r="5" />
        <path d="M5 20h14M8 16h8l-1-3H9z" />
      </>
    ),
    bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4" />,
  };
  return (
    <svg viewBox="0 0 24 24" width={`${size}mm`} height={`${size}mm`} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {p[name]}
    </svg>
  );
}

function IconDot({ name, color = AI, bg = TINT, d = 15 }: { name: Parameters<typeof Icon>[0]["name"]; color?: string; bg?: string; d?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: `${d}mm`, height: `${d}mm`, borderRadius: "50%", background: bg, color, flexShrink: 0 }}>
      <Icon name={name} size={d * 0.55} />
    </span>
  );
}

/* ---------- 紙面 ---------- */

/** サービス資料（印刷してPDFにする元のページ） */
export default function ShiryoDocument() {
  const db = mfgShowcase();
  const faq = [FAQ[1], FAQ[2], FAQ[3], FAQ[5]].filter(Boolean);
  const N = LEAD_DOC_PAGES;
  return (
    <div className="doc">
      <style>{css}</style>

      {/* 1. 表紙：余白の多い生成りに、藍の大きな色面。右上の角が折れて真鍮がのぞく（野帳のしおり） */}
      <section className="sheet" style={{ padding: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-horizontal.svg" alt={SERVICE_NAME} style={{ position: "absolute", right: "18mm", top: "13mm", height: "12mm" }} />
        <div style={{ position: "absolute", left: "18mm", top: "15mm" }}>
          <p className="en" style={{ fontSize: "13pt", color: AI, letterSpacing: ".16em" }}>
            SERVICE GUIDE
          </p>
          <p style={{ fontSize: "10.5pt", fontWeight: 700, color: MUTED, marginTop: "1mm", letterSpacing: ".1em" }}>サービス資料 ・ {asOf()}版</p>
        </div>
        <div style={{ position: "absolute", left: "18mm", right: "18mm", top: "40mm", bottom: "22mm", background: AI, clipPath: "polygon(0 0, calc(100% - 44mm) 0, 100% 44mm, 100% 100%, 0 100%)" }}>
          <div style={{ position: "absolute", left: "16mm", top: "22mm", color: PAPER, maxWidth: "150mm" }}>
            <p style={{ fontSize: "13pt", fontWeight: 700, letterSpacing: ".1em", color: BRASS }}>製造業のための、ホームページの記事づくり</p>
            <h1 style={{ fontSize: "40pt", fontWeight: 900, lineHeight: 1.3, marginTop: "6mm", letterSpacing: "-.01em" }}>
              いつもの仕事を、
              <br />
              誰かの頼む理由に。
            </h1>
            <p style={{ fontSize: "13pt", lineHeight: 1.8, marginTop: "8mm", opacity: 0.92 }}>
              質問に答えるだけで、AIにも、頼む人にも伝わる記事が、
              <br />
              自社のホームページに毎月たまっていきます。
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/guide/shiori-cheer.webp" alt="" style={{ position: "absolute", right: "20mm", bottom: 0, height: "112mm", objectFit: "contain" }} />
        </div>
        {/* 折れた角 */}
        <div aria-hidden style={{ position: "absolute", right: "18mm", top: "40mm", width: "44mm", height: "44mm", background: BRASS, clipPath: "polygon(0 0, 100% 100%, 0 100%)" }} />
        <div aria-hidden style={{ position: "absolute", right: "18mm", top: "40mm", width: "44mm", height: "44mm", background: "rgba(31,42,51,.22)", clipPath: "polygon(0 0, 100% 100%, 0 100%)", transform: "translate(1.2mm,1.2mm)", filter: "blur(1.5mm)", zIndex: -0 }} />
        <p style={{ position: "absolute", left: "18mm", bottom: "9mm", fontSize: "10pt", color: MUTED, letterSpacing: ".06em" }}>
          {SERVICE_NAME}（エーアイオー えらばれちょう） ・ {HOST}
        </p>
      </section>

      {/* 2. 私たちの願い：写真に言葉を重ねる見開き＋理念とミッション */}
      <section className="sheet" style={{ padding: 0, display: "grid", gridTemplateColumns: "150mm 1fr" }}>
        <div style={{ position: "relative", height: "210mm" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/shiryo/photo-window.jpg" alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "60% 50%", display: "block" }} />
          <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(20,40,60,.62) 0%, rgba(20,40,60,.12) 48%, rgba(20,40,60,.55) 100%)" }} />
          <p className="en" style={{ position: "absolute", left: "16mm", top: "14mm", color: BRASS, fontSize: "11pt", letterSpacing: ".14em" }}>
            PHILOSOPHY
          </p>
          <p style={{ position: "absolute", left: "16mm", top: "21mm", color: "#fff", fontSize: "25pt", fontWeight: 900, lineHeight: 1.45 }}>
            いい腕を、
            <br />
            知り合いだけの
            <br />
            ものにしない。
          </p>
          <p style={{ position: "absolute", left: "16mm", right: "16mm", bottom: "14mm", color: "#fff", fontSize: "10.5pt", lineHeight: 1.85, opacity: 0.95 }}>
            長い付き合いのお客様は、その会社の腕をよく知っています。
            <br />
            けれど、まだ会ったことのない人には、その腕が見えていません。
          </p>
        </div>
        <div style={{ position: "relative", padding: "16mm 16mm 18mm 14mm", display: "flex", flexDirection: "column" }}>
          <p style={{ display: "flex", alignItems: "center", gap: "3mm" }}>
            <span className="en" style={{ background: AI, color: "#fff", fontSize: "9pt", padding: "1mm 2.6mm" }}>
              OUR WISH
            </span>
            <span style={{ fontSize: "11.5pt", fontWeight: 900, color: AI, letterSpacing: ".08em" }}>私たちの願い</span>
          </p>
          <dl style={{ marginTop: "9mm", display: "grid", gap: "8mm" }}>
            {[
              { en: "Essence", ja: "芯のことば", t: BRAND_ESSENCE, d: BRAND_PHILOSOPHY.body[1] },
              { en: "Mission", ja: "すること", t: BRAND_MISSION.title, d: "書くのはAIでも、確かめて世に出すのは社長です。AIに選ばれたあと、人に選ばれること。いちばん大切にしているのは、そこです。" },
            ].map((x) => (
              <div key={x.en} style={{ borderTop: `1px solid ${LINE}`, paddingTop: "4mm" }}>
                <dt style={{ display: "flex", alignItems: "baseline", gap: "2.5mm" }}>
                  <span className="en" style={{ fontSize: "14pt", color: AI }}>
                    {x.en}
                  </span>
                  <span className="s" style={{ fontSize: "8.5pt" }}>
                    {x.ja}
                  </span>
                </dt>
                <dd style={{ fontSize: "14pt", fontWeight: 900, lineHeight: 1.55, marginTop: "1.5mm" }}>{x.t}</dd>
                <dd className="t" style={{ marginTop: "1.5mm", fontSize: "10.5pt" }}>
                  {x.d}
                </dd>
              </div>
            ))}
          </dl>
          <div style={{ marginTop: "auto", background: BAND, borderRadius: "2mm", padding: "4mm 5mm" }}>
            <p style={{ fontSize: "11pt", fontWeight: 900, color: AI }}>AIO（エーアイオー）とは？</p>
            <p className="t" style={{ fontSize: "10pt", marginTop: "1mm" }}>
              お客様がAI（ChatGPTやGoogleのAIによる概要など）に相談したとき、答えの中で会社の仕事を正しく紹介してもらえるよう、ホームページの記事を整えることです。
            </p>
          </div>
          <Folio n={2} en="Our Wish" />
        </div>
      </section>

      {/* 3. いま起きていること：3つの流れ＋よくある紹介文と知りたいことの差 */}
      <section className="sheet">
        <Head en="NOW" ja="いま起きていること" title="頼む人は、AIに相談してから会社を比べています。" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", marginTop: "7mm", columnGap: "1mm" }}>
          {[
            { t: "AIに相談する", icon: "talk" as const },
            { t: "紹介された会社を読む", icon: "search" as const },
            { t: "ここに頼もう、と決める", icon: "mail" as const },
          ].map((s, i) => (
            <div key={s.t} className={`chev${i === 0 ? " first" : ""}`} style={{ fontSize: "12.5pt", background: i === 2 ? SUMI : AI }}>
              <span className="en" style={{ color: BRASS, marginRight: "2mm" }}>
                0{i + 1}
              </span>
              {s.t}
            </div>
          ))}
          {[
            { icon: "talk" as const, d: "「アルミの試作を10個だけ頼める会社は？」とChatGPTやGoogleのAIに聞く" },
            { icon: "search" as const, d: "答えに出た会社のホームページで、できること・ロット・納期を確かめる" },
            { icon: "mail" as const, d: "自分の困りごとに答えている会社に、電話やフォームで相談する" },
          ].map((s) => (
            <div key={s.d} className="pcard" style={{ display: "flex", gap: "4mm", alignItems: "center", padding: "5mm", marginTop: "2.5mm", marginRight: "2mm" }}>
              <IconDot name={s.icon} d={14} />
              <p className="t">{s.d}</p>
            </div>
          ))}
        </div>
        <p className="pill" style={{ marginTop: "8mm" }}>
          AIも人も、仕事の中身が書いてある会社を選ぶ
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 14mm 1.55fr", alignItems: "center", marginTop: "5mm" }}>
          <div style={{ border: "1px dashed #a9a291", borderRadius: "2.5mm", padding: "5mm 6mm", background: "rgba(255,255,255,.4)" }}>
            <p style={{ fontSize: "10.5pt", fontWeight: 900, color: MUTED }}>よくある紹介文</p>
            <ul style={{ listStyle: "none", marginTop: "2mm" }}>
              {BRAND_GAP.common.map((c) => (
                <li key={c} style={{ fontSize: "12pt", color: MUTED, lineHeight: 1.85, textDecoration: "line-through", textDecorationColor: "rgba(91,101,112,.45)" }}>
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <span style={{ justifySelf: "center", width: 0, height: 0, borderTop: "6mm solid transparent", borderBottom: "6mm solid transparent", borderLeft: `7mm solid ${AI}` }} aria-hidden />
          <div>
            <p style={{ fontSize: "10.5pt", fontWeight: 900, color: AI }}>頼む人が本当に知りたいこと</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2.5mm", marginTop: "2mm" }}>
              {BRAND_GAP.wanted.map((w) => (
                <div key={w.q} className="pcard" style={{ padding: "3.5mm 4mm", borderLeft: `3px solid ${BRASS}` }}>
                  <b style={{ display: "block", fontSize: "11.5pt", lineHeight: 1.5 }}>{w.q}</b>
                  <span className="s" style={{ display: "block", marginTop: "1mm", fontSize: "9pt" }}>
                    {w.a}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <Folio n={3} en="What is happening now" />
      </section>

      {/* 4. 扉：藍の全面に3つのタイル */}
      <section className="sheet" style={{ background: AI, color: PAPER, display: "grid", gridTemplateColumns: "1fr 1fr", alignItems: "center", padding: "0 22mm" }}>
        <div>
          <p className="en" style={{ fontSize: "34pt", lineHeight: 1.25, fontWeight: 600, letterSpacing: ".04em" }}>
            Our
            <br />
            <span style={{ fontWeight: 700 }}>Approach</span>
          </p>
          <p style={{ fontSize: "22pt", fontWeight: 900, lineHeight: 1.5, marginTop: "8mm" }}>
            見つけてもらえて、
            <br />
            選んでもらえる
            <br />
            ホームページへ。
          </p>
          <p style={{ fontSize: "11.5pt", lineHeight: 1.85, marginTop: "6mm", opacity: 0.88, maxWidth: "110mm" }}>{SERVICE_NAME}は、この3つを毎月の仕組みにしました。</p>
        </div>
        <ul style={{ listStyle: "none", display: "grid", gap: "7mm" }}>
          {[
            { c: BRASS, ink: SUMI, en: "Found", t: "見つけてもらえる", d: "AIと検索が読み取れる記事が、毎月たまる" },
            { c: "#8fb3d6", ink: SUMI, en: "Chosen", t: "選んでもらえる", d: "数字・事例・断る仕事まで書く" },
            { c: PAPER, ink: AI, en: "Keep going", t: "続けられる", d: "社長は、話して確かめるだけ" },
          ].map((x) => (
            <li key={x.en} style={{ display: "grid", gridTemplateColumns: "26mm 1fr", border: "1px solid rgba(247,244,236,.55)", minHeight: "26mm" }}>
              <span style={{ background: x.c, color: x.ink, display: "flex", alignItems: "center", justifyContent: "center" }} className="en">
                <span style={{ fontSize: "10pt" }}>{x.en}</span>
              </span>
              <span style={{ padding: "4mm 6mm", alignSelf: "center" }}>
                <b style={{ display: "block", fontSize: "16pt" }}>{x.t}</b>
                <span style={{ display: "block", fontSize: "11pt", opacity: 0.88, marginTop: "1mm" }}>{x.d}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="folio" style={{ color: "rgba(247,244,236,.7)" }}>
          <span>
            <b style={{ color: BRASS }}>04</b>
            {SERVICE_NAME} サービス資料
          </span>
          <span className="en" style={{ fontWeight: 600 }}>
            Our Approach
          </span>
        </div>
      </section>

      {/* 5. しくみ：INPUT → PROCESS → OUTPUT → OUTCOME と、数字で見る */}
      <section className="sheet" style={{ padding: "13mm 16mm 16mm" }}>
        <div style={{ background: BAND, borderRadius: "2mm", padding: "6mm 7mm 5mm" }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <p style={{ display: "flex", alignItems: "baseline", gap: "3mm" }}>
              <span className="en" style={{ fontSize: "22pt", color: AI }}>
                HOW IT WORKS
              </span>
              <span style={{ fontSize: "12pt", fontWeight: 900 }}>話すだけで、記事がたまるしくみ</span>
            </p>
            <span className="s">社長がすること：答える・読んで直す・載せる</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.35fr 1fr 1.15fr", columnGap: "1.5mm", marginTop: "4mm" }}>
            {["INPUT", "PROCESS", "OUTPUT", "OUTCOME"].map((h) => (
              <p key={h} className="en" style={{ textAlign: "center", fontSize: "13pt", color: SUMI }}>
                {h}
              </p>
            ))}
            {["社長の話", "聞く・書く・確かめる", "毎月の記事", "めざす変化"].map((h, i) => (
              <div key={h} className={`chev${i === 0 ? " first" : ""}`} style={{ fontSize: "11.5pt", marginTop: "1.5mm", background: i === 3 ? SUMI : AI }}>
                {h}
              </div>
            ))}
            <div className="pcard" style={{ padding: "5mm", marginTop: "2.5mm" }}>
              {[
                { i: "mic" as const, t: "声で答える", d: "スマホに話すだけ" },
                { i: "talk" as const, t: "文字で答える", d: "わからない質問は飛ばせる" },
                { i: "doc" as const, t: "写真1枚から", d: "現場の写真も材料に" },
              ].map((x) => (
                <p key={x.t} style={{ display: "flex", gap: "3mm", alignItems: "center", marginBottom: "3mm" }}>
                  <IconDot name={x.i} d={10} />
                  <span>
                    <b style={{ display: "block", fontSize: "11.5pt" }}>{x.t}</b>
                    <span className="s" style={{ fontSize: "9pt" }}>
                      {x.d}
                    </span>
                  </span>
                </p>
              ))}
            </div>
            <div className="pcard" style={{ padding: "5mm 5mm", marginTop: "2.5mm" }}>
              {[
                { n: "01", t: "聞く", d: "しおりが業種に合った質問を一問ずつ。足りない所は理由を添えて最大4回まで聞き返す" },
                { n: "02", t: "書く", d: "答えをもとにAIが下書き。答えにない実績や数字は書かない" },
                { n: "03", t: "確かめる", d: "別のAIが13項目で点検し、いまの点数と上げるヒントを出す" },
              ].map((x) => (
                <p key={x.n} style={{ display: "grid", gridTemplateColumns: "9mm 1fr", marginBottom: "2.6mm" }}>
                  <span className="num" style={{ fontSize: "15pt" }}>
                    {x.n}
                  </span>
                  <span>
                    <b style={{ fontSize: "11.5pt" }}>{x.t}</b>
                    <span className="s" style={{ display: "block", fontSize: "9pt", color: SUMI }}>
                      {x.d}
                    </span>
                  </span>
                </p>
              ))}
            </div>
            <div className="pcard" style={{ padding: "5mm", marginTop: "2.5mm" }}>
              <p style={{ fontSize: "10pt", fontWeight: 900, color: AI }}>■ 毎月の記事</p>
              <p style={{ marginTop: "1mm" }}>
                <span className="num" style={{ fontSize: "26pt" }}>1〜10</span>
                <span style={{ fontSize: "11pt", fontWeight: 900 }}> 本／月</span>
              </p>
              <p className="s" style={{ fontSize: "9pt" }}>頼む人の疑問に答える形で</p>
              <p style={{ fontSize: "10pt", fontWeight: 900, color: AI, marginTop: "3.5mm" }}>■ 記事ごとの点数</p>
              <p style={{ marginTop: "1mm" }}>
                <span className="num" style={{ fontSize: "26pt" }}>100</span>
                <span style={{ fontSize: "11pt", fontWeight: 900 }}> 点満点</span>
              </p>
              <p className="s" style={{ fontSize: "9pt" }}>点数で止めず、上げるヒントを</p>
            </div>
            <div className="pcard" style={{ padding: "5mm", marginTop: "2.5mm", display: "flex", flexDirection: "column", gap: "2.5mm" }}>
              <p style={{ display: "flex", gap: "2.5mm", alignItems: "flex-start" }}>
                <span style={{ fontSize: "8.5pt", fontWeight: 900, border: `1px solid ${AI}`, color: AI, borderRadius: "1mm", padding: ".4mm 1.4mm", whiteSpace: "nowrap" }}>AI</span>
                <span className="t" style={{ fontSize: "10.5pt" }}>会社の仕事を正しく伝える手がかりが増える</span>
              </p>
              <p style={{ display: "flex", gap: "2.5mm", alignItems: "flex-start" }}>
                <span style={{ fontSize: "8.5pt", fontWeight: 900, border: `1px solid ${AI}`, color: AI, borderRadius: "1mm", padding: ".4mm 1.4mm", whiteSpace: "nowrap" }}>人</span>
                <span className="t" style={{ fontSize: "10.5pt" }}>読んだ人が「ここに頼めるか」を判断できる</span>
              </p>
              <span style={{ alignSelf: "center", width: 0, height: 0, borderLeft: "4mm solid transparent", borderRight: "4mm solid transparent", borderTop: `3.5mm solid ${SUMI}` }} aria-hidden />
              <p style={{ background: SUMI, color: "#fff", borderRadius: "999px", textAlign: "center", fontSize: "11pt", fontWeight: 900, padding: "1.6mm 0" }}>自社HPに、仕事の台帳を</p>
            </div>
          </div>
          <p style={{ textAlign: "center", fontSize: "15pt", fontWeight: 900, letterSpacing: ".3em", color: SUMI, marginTop: "4.5mm" }}>いつもの仕事を、誰かの頼む理由に</p>
        </div>
        {/* 数字で見る */}
        <div style={{ display: "grid", gridTemplateColumns: "34mm repeat(5, 1fr)", alignItems: "center", marginTop: "6mm", gap: "3mm" }}>
          <p style={{ border: `1.5px solid ${AI}`, color: AI, borderRadius: "999px", textAlign: "center", fontSize: "11pt", fontWeight: 900, padding: "2mm 0", letterSpacing: ".1em" }}>数字で見る</p>
          {[
            { i: "book" as const, k: "製造業データベース", n: db.total.toLocaleString("ja-JP"), u: "件" },
            { i: "list" as const, k: "集めた業種", n: String(db.industries), u: "業種" },
            { i: "check" as const, k: "AIOのチェック", n: "13", u: "項目" },
            { i: "talk" as const, k: "聞き返し（深掘り）", n: "4", u: "回まで" },
            { i: "calendar" as const, k: "はじめてのお試し", n: "7", u: "日間" },
          ].map((x) => (
            <div key={x.k} style={{ display: "flex", alignItems: "center", gap: "2.5mm" }}>
              <IconDot name={x.i} d={12} />
              <p>
                <span className="s" style={{ display: "block", fontSize: "8.5pt", color: SUMI, fontWeight: 700 }}>
                  {x.k}
                </span>
                <span className="num" style={{ fontSize: "21pt" }}>
                  {x.n}
                </span>
                <span style={{ fontSize: "10pt", fontWeight: 900, color: AI }}> {x.u}</span>
              </p>
            </div>
          ))}
        </div>
        <p className="s" style={{ fontSize: "8pt", marginTop: "2mm", textAlign: "right" }}>
          データベースの件数・業種数は{asOf()}時点。毎週更新しています。
        </p>
        <Folio n={5} en="How it works" />
      </section>

      {/* 6. インタビューの組み：話が記事になるまで */}
      <section className="sheet" style={{ display: "grid", gridTemplateColumns: "1fr 92mm", gap: "10mm" }}>
        <div>
          <Head en="SAMPLE" ja="話が、記事になるまで" title={<>社長がいつも話していることが、<br />いちばんの材料です。</>} />
          <p className="s" style={{ marginTop: "2mm" }}>{BRAND_SAMPLE.company}の例です。</p>
          <ol style={{ listStyle: "none", marginTop: "6mm", display: "grid", gap: "4.5mm" }}>
            {BRAND_SAMPLE.talk.map((t, i) =>
              t.who === "guide" ? (
                <li key={i} style={{ display: "grid", gridTemplateColumns: "12mm 1fr", alignItems: "start" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/guide/shiori-face.webp" alt="" style={{ width: "10mm", height: "10mm", borderRadius: "50%", background: TINT, objectFit: "cover" }} />
                  <p style={{ fontSize: "13pt", fontWeight: 900, color: AI, lineHeight: 1.55, paddingTop: "1.5mm" }}>{t.text}</p>
                </li>
              ) : (
                <li key={i} style={{ display: "grid", gridTemplateColumns: "12mm 1fr", alignItems: "start" }}>
                  <span style={{ width: "10mm", height: "10mm", borderRadius: "50%", background: SUMI, color: "#fff", fontSize: "9pt", fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>社長</span>
                  <p className="t" style={{ fontSize: "12pt", paddingTop: "1.5mm" }}>
                    {t.text}
                  </p>
                </li>
              ),
            )}
          </ol>
          <div style={{ marginTop: "8mm", borderTop: `1px solid ${LINE}`, paddingTop: "5mm" }}>
            <Shiori mood="point" line="話したくないこと（取引先・図面・価格など）は、答えなくて大丈夫。記事は載せる前に、社長が読んで直せます。" size={24} />
          </div>
        </div>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <p style={{ fontSize: "10pt", fontWeight: 900, color: AI, textAlign: "center" }}>▼ この話から、できた記事の見出しと書き出し</p>
          <article className="pcard" style={{ marginTop: "3mm", padding: "7mm 7mm 6mm", boxShadow: "2mm 2.5mm 0 rgba(31,42,51,.10)", borderTop: `6px solid ${AI}` }}>
            <p className="en" style={{ fontSize: "9pt", color: MUTED }}>ARTICLE</p>
            <h3 style={{ fontSize: "15pt", fontWeight: 900, lineHeight: 1.5, marginTop: "1mm" }}>{BRAND_SAMPLE.article.heading}</h3>
            <p className="t" style={{ fontSize: "10.5pt", marginTop: "3mm" }}>
              {BRAND_SAMPLE.article.body}
            </p>
            <p style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4mm", borderTop: `1px dashed ${LINE}`, paddingTop: "3mm" }}>
              <span style={{ fontSize: "9.5pt", fontWeight: 900, whiteSpace: "nowrap", marginRight: "3mm" }}>AIOのチェック</span>
              <span className="s" style={{ fontSize: "9pt" }}>
                次のヒント：かかった日数を書くと、頼む人が判断しやすくなります
              </span>
            </p>
          </article>

        </div>
        <Folio n={6} en="From talk to article" />
      </section>

      {/* 7. 強み：ほかにない3つの支え */}
      <section className="sheet">
        <Head en="STRENGTH" ja="ほかにない、3つの支え" title="製造業のことを知っている案内役が、毎月そばに。" />
        <div style={{ display: "grid", gridTemplateColumns: "1.25fr 1fr 1fr", gap: "6mm", marginTop: "7mm" }}>
          <div style={{ background: AI, color: PAPER, borderRadius: "2.5mm", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/shiryo/photo-hands.jpg" alt="" style={{ width: "100%", height: "40mm", objectFit: "cover", display: "block" }} />
            <div style={{ padding: "5mm 7mm 6mm" }}>
              <p style={{ fontSize: "11pt", fontWeight: 700, opacity: 0.85 }}>{SERVICE_NAME}独自の 製造業データベース</p>
              <p style={{ marginTop: "1mm" }}>
                <span className="en" style={{ fontSize: "40pt", color: BRASS }}>
                  {db.total.toLocaleString("ja-JP")}
                </span>
                <span style={{ fontSize: "15pt", fontWeight: 900 }}> 件</span>
              </p>
              <p style={{ fontSize: "10.5pt", lineHeight: 1.75, opacity: 0.92 }}>{db.industries}業種の悩み、発注する人の疑問、依頼先を決める理由。質問づくり・記事の案・AIの点検に使っています。</p>
            </div>
          </div>
          {[
            { i: "check" as const, en: "AIO CHECK", t: "AIOのチェック", d: "AIにも人にも伝わるかを13項目で確かめ、記事に「いまの点数（100点満点）」と、点数を上げるヒントを出します。", pts: ["質問に答えているか", "数字や事例があるか", "専門の言葉に説明があるか"] },
            { i: "doc" as const, en: "HONEST", t: "うそを書かない仕組み", d: "答えにない実績や数字は書かないようAIに指示し、別のAIが点検。最後は社長が読んで、直してから載せます。", pts: ["書くAIと点検するAIを分ける", "足りない所は社長に聞き返す", "公開の前に社長が確かめる"] },
          ].map((x) => (
            <div key={x.t} className="pcard" style={{ padding: "7mm 7mm 6mm", display: "flex", flexDirection: "column" }}>
              <IconDot name={x.i} d={14} />
              <p className="en" style={{ fontSize: "9pt", color: MUTED, marginTop: "4mm" }}>
                {x.en}
              </p>
              <b style={{ fontSize: "16pt", marginTop: ".5mm" }}>{x.t}</b>
              <p className="t" style={{ fontSize: "10.5pt", marginTop: "2.5mm" }}>
                {x.d}
              </p>
              <ul style={{ listStyle: "none", marginTop: "auto", paddingTop: "3mm", borderTop: `1px solid ${LINE}` }}>
                {x.pts.map((p) => (
                  <li key={p} style={{ fontSize: "10pt", lineHeight: 1.9, fontWeight: 700 }}>
                    <span style={{ color: BRASS, marginRight: "1.5mm" }}>■</span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "7mm" }}>
          <p className="pill">記事づくりの約束　{BRAND_PROMISE_HEADING}</p>
          <ol style={{ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "3mm", marginTop: "3.5mm" }}>
            {BRAND_PROMISES.map((x, i) => (
              <li key={x.title} style={{ display: "flex", gap: "2mm", alignItems: "flex-start" }}>
                <span className="num" style={{ fontSize: "14pt", color: BRASS }}>
                  {["一", "二", "三", "四", "五"][i]}
                </span>
                <span style={{ fontSize: "10pt", fontWeight: 700, lineHeight: 1.55 }}>{x.title}</span>
              </li>
            ))}
          </ol>
        </div>
        <Folio n={7} en="Our strength" />
      </section>

      {/* 8. 続ける：はじめてからの道のり（年表の組み） */}
      <section className="sheet">
        <Head en="ROADMAP" ja="続けられる仕組み" title="1本で終わらせない。綴じた分だけ、会社の厚みになる。" />
        <div style={{ position: "relative", marginTop: "4mm", height: "112mm" }}>
          {/* 軸 */}
          <div aria-hidden style={{ position: "absolute", left: 0, right: "34mm", top: "56mm", height: "3mm", background: "#fff", borderRadius: "999px", boxShadow: `inset 0 0 0 1px ${LINE}` }} />
          {[
            { at: "1日目", t: "お申し込み・お試し", d: "会社名とメールで始められます。7日目までに解約すれば0円。", up: true, i: "mail" as const },
            { at: "1週目", t: "最初の1本", d: "しおりの質問に答えて、最初の記事を仕上げます。", up: false, i: "talk" as const },
            { at: "毎月", t: "記事がたまる", d: "毎月1〜10本。書くたびにスタンプ帳が進みます。", up: true, i: "stamp" as const },
            { at: "毎月1日", t: "しおり通信", d: "書いた本数、点数、検索での見られ方をメールで。", up: false, i: "bell" as const },
            { at: "相談のたびに", t: "お問い合わせの記録", d: "どこで知ったか（AI・検索・紹介）を残し、手応えを確かめます。", up: true, i: "list" as const },
          ].map((x, i) => {
            const left = `${2 + i * 41}mm`;
            return (
              <Fragment key={x.at}>
                <span aria-hidden style={{ position: "absolute", left: `calc(${left} + 19.6mm)`, width: "0.6mm", background: AI, opacity: 0.5, ...(x.up ? { top: "50mm", height: "7mm" } : { top: "59mm", height: "6mm" }) }} />
                <span aria-hidden style={{ position: "absolute", left: `calc(${left} + 17mm)`, top: "54.5mm", width: "6mm", height: "6mm", borderRadius: "50%", background: AI, border: "1.5mm solid #fff", boxSizing: "border-box" }} />
                <div className="pcard" style={{ position: "absolute", left, width: "40mm", boxSizing: "border-box", padding: "3.5mm 4mm 4mm", ...(x.up ? { bottom: "62mm" } : { top: "65mm" }), borderTop: `4px solid ${x.up ? AI : BRASS}` }}>
                  <p style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "11.5pt", fontWeight: 900, color: AI, lineHeight: 1.3, whiteSpace: "nowrap" }}>{x.at}</span>
                    <IconDot name={x.i} d={8} />
                  </p>
                  <b style={{ display: "block", fontSize: "11.5pt", lineHeight: 1.4, marginTop: "1.5mm" }}>{x.t}</b>
                  <p className="t" style={{ fontSize: "9.5pt", lineHeight: 1.55, marginTop: "1mm" }}>
                    {x.d}
                  </p>
                </div>
              </Fragment>
            );
          })}
          <div style={{ position: "absolute", right: 0, top: "32mm", width: "52mm", height: "52mm", background: AI, color: "#fff", clipPath: "polygon(0 0, 82% 0, 100% 50%, 82% 100%, 0 100%)", display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: "7mm", boxSizing: "border-box" }}>
            <p className="en" style={{ fontSize: "10pt", color: BRASS }}>GOAL</p>
            <p style={{ fontSize: "14pt", fontWeight: 900, lineHeight: 1.45, marginTop: "1mm" }}>
              自社HPを、
              <br />
              仕事の台帳に
            </p>
          </div>
        </div>
        <div style={{ position: "absolute", right: "18mm", bottom: "16mm", maxWidth: "150mm" }}>
          <Shiori mood="cheer" line="ちょっと厳しめに、でもずっといっしょに走ります。" size={20} />
        </div>
        <Folio n={8} en="Roadmap" />
      </section>

      {/* 9. 料金とよくある質問 */}
      <section className="sheet">
        <Head en="PRICE" ja="料金とよくある質問" title="月に1本から。いつでもやめられます。" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "10mm", marginTop: "6mm" }}>
          <div className="pcard" style={{ padding: "7mm 8mm", borderTop: `6px solid ${AI}` }}>
            <p style={{ fontSize: "11pt", fontWeight: 900 }}>月額</p>
            <p>
              <span className="num" style={{ fontSize: "46pt" }}>55,000</span>
              <span style={{ fontSize: "15pt", fontWeight: 900 }}> 円</span>
              <span style={{ fontSize: "11pt" }}>（税込）</span>
            </p>
            <p style={{ fontSize: "11pt", fontWeight: 700, marginTop: "1mm" }}>税抜 50,000円 ・ 記事は毎月1本から10本まで</p>
            <ul style={{ listStyle: "none", marginTop: "5mm", display: "grid", gap: "2.5mm" }}>
              {[
                { i: "calendar" as const, t: "7日間のお試しつき", d: "7日目までに解約すれば0円。8日目から自動で有料になり、前日にメールでお知らせします。" },
                { i: "yen" as const, t: "お支払いはクレジットカード", d: "毎月自動で更新します。" },
                { i: "check" as const, t: "解約はマイページからいつでも", d: "途中で解約しても、お支払い済みの期間の終わりまで使えます。" },
              ].map((x) => (
                <li key={x.t} style={{ display: "flex", gap: "3mm", alignItems: "flex-start" }}>
                  <IconDot name={x.i} d={9} />
                  <span>
                    <b style={{ display: "block", fontSize: "11.5pt" }}>{x.t}</b>
                    <span className="s" style={{ fontSize: "9.5pt", color: SUMI }}>
                      {x.d}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <dl style={{ display: "grid", gap: "3mm", alignContent: "start" }}>
            {faq.map((f) => (
              <div key={f.q} style={{ borderBottom: `1px solid ${LINE}`, paddingBottom: "3.5mm" }}>
                <dt style={{ fontSize: "13pt", fontWeight: 900, display: "flex", gap: "2.5mm" }}>
                  <span className="en" style={{ color: AI }}>Q</span>
                  {f.q}
                </dt>
                <dd className="t" style={{ fontSize: "10.5pt", marginTop: "1.5mm", display: "flex", gap: "2.5mm" }}>
                  <span className="en" style={{ color: BRASS, fontSize: "13pt" }}>A</span>
                  <span>{f.a}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <Folio n={9} en="Price & FAQ" />
      </section>

      {/* 10. 裏表紙：始め方とQRコード */}
      <section className="sheet" style={{ padding: 0 }}>
        <div style={{ position: "absolute", inset: "0 0 0 auto", width: "112mm", background: AI }} aria-hidden />
        <div style={{ position: "absolute", left: "18mm", top: "16mm", width: "150mm" }}>
          <p style={{ display: "flex", alignItems: "center", gap: "3mm" }}>
            <span className="en" style={{ background: AI, color: "#fff", fontSize: "9pt", padding: "1mm 2.6mm" }}>
              START
            </span>
            <span style={{ fontSize: "11.5pt", fontWeight: 900, color: AI, letterSpacing: ".08em" }}>始め方</span>
          </p>
          <h2 className="h" style={{ marginTop: "3.5mm", fontSize: "28pt" }}>
            まずは30秒、
            <br />
            ためしてみてください。
          </h2>
          <ol style={{ listStyle: "none", marginTop: "7mm", display: "grid", gap: "3mm" }}>
            {[
              { t: "登録なしで、30秒ためす", d: "会社のことを3つと、質問に1つ答えると、記事の書き出しができます。" },
              { t: "お申し込み", d: "会社名とメールアドレスで始められます。" },
              { t: "最初の1本をいっしょに", d: "しおりの質問に答えて仕上げ、ホームページに載せます。" },
            ].map((s, i) => (
              <li key={s.t} style={{ display: "grid", gridTemplateColumns: "13mm 1fr", alignItems: "center", borderBottom: `1px solid ${LINE}`, paddingBottom: "3mm" }}>
                <span className="num" style={{ fontSize: "24pt" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <b style={{ display: "block", fontSize: "13.5pt" }}>{s.t}</b>
                  <span className="t" style={{ display: "block", fontSize: "10.5pt" }}>
                    {s.d}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <div style={{ marginTop: "7mm", fontSize: "9.5pt", lineHeight: 1.8, color: MUTED }}>
            <b style={{ color: SUMI }}>運営</b>　{COMPANY.name}
            <br />〒{COMPANY.postalCode} {COMPANY.address}
            <br />
            お問い合わせ：{COMPANY.email}
          </div>
        </div>
        <div style={{ position: "absolute", right: 0, top: 0, width: "112mm", height: "210mm", color: PAPER, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "5mm" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/guide/shiori-bow.webp" alt="" style={{ height: "46mm", objectFit: "contain" }} />
          <p style={{ fontFamily: "var(--font-maru)", fontWeight: 700, fontSize: "12pt", lineHeight: 1.7, textAlign: "center" }}>
            あなたの仕事の話、
            <br />
            聞かせてください。
          </p>
          <a href={`${SITE_URL}/try?from=shiryo-pdf`} style={{ background: PAPER, borderRadius: "3mm", padding: "5mm", display: "block", textDecoration: "none", color: SUMI, textAlign: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/shiryo/qr-try.svg" alt="30秒ためすページのQRコード" style={{ width: "34mm", height: "34mm", display: "block" }} />
            <span style={{ display: "block", fontSize: "10pt", fontWeight: 900, marginTop: "2.5mm" }}>30秒ためす</span>
            <span className="en" style={{ display: "block", fontSize: "8.5pt", color: MUTED }}>
              {HOST}/try
            </span>
          </a>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal-white.svg" alt={SERVICE_NAME} style={{ height: "9mm", marginTop: "4mm" }} />
        </div>
        <p className="s" style={{ position: "absolute", left: "18mm", bottom: "8mm", width: "160mm", fontSize: "8pt" }}>
          {N}/{N} ・ {asOf()}版 ・ AIに紹介されるか、問い合わせが来るかは、AIと読んだ人が決めます。このサービスは、そのための材料をいっしょにそろえるお手伝いをします。
        </p>
      </section>
    </div>
  );
}
