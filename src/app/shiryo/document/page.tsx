import type { Metadata } from "next";
import { Fragment } from "react";
import { COMPANY, PRICE_LABEL } from "@/lib/about";
import { BRAND_GAP, BRAND_LINE } from "@/lib/brandBook";
import { SERVICE_NAME } from "@/lib/brand";
import { FAQ } from "@/lib/faq";
import { mfgShowcase } from "@/lib/manufacturing";
import { SITE_URL } from "@/lib/publicPages";

// サービス資料の元（A4横・8ページ）。scripts/shiryo/make-pdf.mjs がこのページを印刷して public/shiryo/aio-erabare-guide.pdf にする。
// 中身を変えたら PDF を作り直す。売上や紹介は約束しない（docs/AIO.md）。「既存のお客様は無料」は書かない。数字は確かめられるものだけ。

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: `サービス資料｜${SERVICE_NAME}`,
};

export const dynamic = "force-static";

function asOf(): string {
  const [y, m] = new Date().toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric" }).split("/");
  return `${y}年${m}月`;
}

const css = `
@page { size: A4 landscape; margin: 0; }
html, body { margin: 0; padding: 0; }
body::before, body::after { display: none !important; }
html, body { background: #e9e5da; }
.sheet { width: 297mm; height: 210mm; margin: 12px auto; background: #f7f4ec; position: relative; overflow: hidden; box-sizing: border-box; padding: 16mm 18mm 14mm; page-break-after: always; break-after: page; }
.sheet:last-child { page-break-after: auto; break-after: auto; }
@media print { html, body { background: #f7f4ec; } .sheet { margin: 0; height: 209.6mm; } .no-print { display: none !important; } }
.sheet .folio { position: absolute; left: 18mm; right: 18mm; bottom: 8mm; display: flex; justify-content: space-between; font-size: 9pt; color: #5b6570; border-top: 1px solid #d8d2c4; padding-top: 2.5mm; }
.kicker { font-size: 13pt; font-weight: 700; letter-spacing: .08em; color: #1e4f7c; }
.h { font-size: 30pt; font-weight: 900; line-height: 1.35; margin-top: 3mm; letter-spacing: -.01em; }
.lead { font-size: 14.5pt; line-height: 1.85; margin-top: 4mm; max-width: 200mm; }
.box { background: #fff; border: 1px solid #d8d2c4; border-radius: 3mm; padding: 6mm; }
.num { font-family: var(--font-barlow); font-weight: 700; color: #1e4f7c; }
.bubble { background: #fff; border: 1px solid #c9c2b1; border-radius: 5mm 5mm 5mm 1mm; padding: 3.5mm 5mm; font-family: var(--font-maru); font-weight: 700; font-size: 13.5pt; line-height: 1.7; }
`;

function Folio({ n }: { n: number }) {
  return (
    <div className="folio">
      <span>{SERVICE_NAME} サービス資料</span>
      <span>
        {n} / 8
      </span>
    </div>
  );
}

function Shiori({ mood, line, size = 30 }: { mood: string; line: string; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: "3mm" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/guide/shiori-${mood}.webp`} alt="" style={{ width: `${size}mm`, height: `${size}mm`, objectFit: "contain", flexShrink: 0 }} />
      <div className="bubble">{line}</div>
    </div>
  );
}

/** サービス資料（印刷してPDFにする元のページ） */
export default function ShiryoDocument() {
  const db = mfgShowcase();
  const faq = [FAQ[1], FAQ[2], FAQ[3]].filter(Boolean);
  return (
    <div style={{ fontFeatureSettings: '"palt"' }}>
      <style>{css}</style>

      {/* 1. 表紙 */}
      <section className="sheet" style={{ background: "#1e4f7c", color: "#f7f4ec", padding: "20mm 22mm" }}>
        <div style={{ position: "absolute", left: "22mm", top: 0, width: "6mm", height: "34mm", background: "#e9b53b" }} aria-hidden />
        <p style={{ marginTop: "22mm", fontSize: "13pt", fontWeight: 700, letterSpacing: ".1em", opacity: 0.85 }}>サービス資料</p>
        <p style={{ fontSize: "18pt", fontWeight: 700, marginTop: "6mm" }}>AI時代の、</p>
        <h1 style={{ fontSize: "46pt", fontWeight: 900, lineHeight: 1.15 }}>{SERVICE_NAME}</h1>
        <p style={{ fontSize: "19pt", fontWeight: 900, marginTop: "10mm", lineHeight: 1.5 }}>{BRAND_LINE}</p>
        <p style={{ fontSize: "14.5pt", marginTop: "4mm", lineHeight: 1.8, maxWidth: "150mm", opacity: 0.92 }}>
          製造業の一人親方から30人くらいまでの会社へ。仕事の話に答えるだけで、AIにも、頼む人にも伝わる記事が、自社のホームページにたまっていきます。
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/guide/shiori-cheer.webp" alt="" style={{ position: "absolute", right: "18mm", bottom: "14mm", width: "92mm", height: "92mm", objectFit: "contain" }} />
        <p style={{ position: "absolute", left: "22mm", bottom: "14mm", fontSize: "11pt", opacity: 0.8 }}>
          {SITE_URL.replace(/^https?:\/\//, "")} ・ {asOf()}版
        </p>
      </section>

      {/* 2. 変化 */}
      <section className="sheet">
        <p className="kicker">いま起きていること</p>
        <h2 className="h">頼む人は、AIに相談してから会社を比べています。</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 10mm 1fr 10mm 1fr", alignItems: "stretch", marginTop: "7mm" }}>
          {[
            { n: "1", t: "AIに相談する", d: "「アルミの試作を10個だけ頼める会社は？」とChatGPTやGoogleのAIに聞く" },
            { n: "2", t: "紹介された会社を読む", d: "答えに出た会社のホームページで、できること・ロット・納期を確かめる" },
            { n: "3", t: "ここに頼みたい、と問い合わせる", d: "自分の困りごとに答えている会社に、電話やフォームで相談する" },
          ].map((s, i, all) => (
            <Fragment key={s.n}>
              <div className="box" style={{ padding: "5mm 6mm" }}>
                <span className="num" style={{ fontSize: "24pt", lineHeight: 1 }}>{s.n}</span>
                <b style={{ display: "block", fontSize: "18pt", marginTop: "1mm" }}>{s.t}</b>
                <p style={{ fontSize: "13pt", lineHeight: 1.75, marginTop: "2mm" }}>{s.d}</p>
              </div>
              {i < all.length - 1 && (
                <span style={{ alignSelf: "center", textAlign: "center", fontSize: "20pt", color: "#1e4f7c", fontWeight: 900 }} aria-hidden>
                  →
                </span>
              )}
            </Fragment>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8mm", marginTop: "7mm", alignItems: "end" }}>
          <div style={{ borderLeft: "4px solid #1e4f7c", paddingLeft: "5mm" }}>
            <b style={{ fontSize: "17pt" }}>AIが紹介するのは、仕事の中身が書いてある会社</b>
            <p style={{ fontSize: "13pt", lineHeight: 1.8, marginTop: "2mm" }}>設備の一覧や「高品質・短納期」だけでは、AIも人も判断できません。できる加工、断る仕事、実際の日数。社長がいつも電話で話していることが、いちばんの材料です。</p>
          </div>
          <Shiori mood="think" line="腕はいいのに、まだ出会っていない人には見えていない。それが、いちばんもったいないところです。" size={26} />
        </div>
        <Folio n={2} />
      </section>

      {/* 3. できること */}
      <section className="sheet">
        <p className="kicker">{SERVICE_NAME}でできること</p>
        <h2 className="h">見つけてもらえて、選んでもらえるホームページへ。</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "6mm", marginTop: "7mm" }}>
          {[
            { k: "見つけてもらえる", t: "AIと検索が読み取れる記事が、毎月たまる", d: "頼む人の疑問に答える形で書くので、AIや検索が内容をつかみやすくなります。" },
            { k: "選んでもらえる", t: "「ここに頼みたい」と思える中身になる", d: "数字・事例・断る仕事まで書くから、読んだ人が自分の相談に合うか判断できます。" },
            { k: "続けられる", t: "社長は、話して確かめるだけ", d: "文章を書く必要はありません。声でも文字でも、質問に答えるだけです。" },
          ].map((x) => (
            <div key={x.k} className="box" style={{ padding: "5mm 7mm", borderTop: "5px solid #1e4f7c" }}>
              <p className="kicker" style={{ fontSize: "12pt" }}>{x.k}</p>
              <b style={{ display: "block", fontSize: "18pt", lineHeight: 1.5, marginTop: "2mm" }}>{x.t}</b>
              <p style={{ fontSize: "13pt", lineHeight: 1.8, marginTop: "3mm" }}>{x.d}</p>
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 12mm 1.6fr", alignItems: "center", marginTop: "6mm" }}>
          <div style={{ border: "1px dashed #a9a291", borderRadius: "3mm", padding: "5mm" }}>
            <b style={{ fontSize: "11pt", color: "#5b6570" }}>よくある紹介文</b>
            <p style={{ fontSize: "12.5pt", color: "#5b6570", marginTop: "2mm", lineHeight: 1.8 }}>{BRAND_GAP.common.join("／")}</p>
          </div>
          <span style={{ textAlign: "center", fontSize: "22pt", fontWeight: 900, color: "#1e4f7c" }} aria-hidden>
            →
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3mm" }}>
            <b style={{ gridColumn: "1 / -1", fontSize: "11pt", color: "#1e4f7c" }}>頼む人が本当に知りたいこと</b>
            {BRAND_GAP.wanted.map((w) => (
              <div key={w.q} style={{ background: "#fff", border: "1px solid #d8d2c4", borderRadius: "2mm", padding: "3mm 4mm" }}>
                <b style={{ display: "block", fontSize: "11.5pt", lineHeight: 1.5 }}>{w.q}</b>
              </div>
            ))}
          </div>
        </div>
        <p style={{ fontSize: "10pt", color: "#5b6570", marginTop: "5mm" }}>AIに紹介されるか、問い合わせが来るかは、AIと読んだ人が決めます。このサービスは、そのための材料をいっしょにそろえるお手伝いをします。</p>
        <Folio n={3} />
      </section>

      {/* 4. 仕組み */}
      <section className="sheet">
        <p className="kicker">しくみ</p>
        <h2 className="h">話すだけで、記事がたまる。4つの流れ。</h2>
        <ol style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0", marginTop: "10mm", border: "1px solid #d8d2c4", borderRadius: "3mm", overflow: "hidden", background: "#d8d2c4", columnGap: "1px" }}>
          {[
            { n: "01", t: "聞く", d: "案内役のしおりが、業種に合った質問を一問ずつ。声で答えてもOK。", who: "社長：答える" },
            { n: "02", t: "書く", d: "答えをもとに、AIが記事の下書きを作ります。答えにないことは書きません。", who: "AI" },
            { n: "03", t: "確かめる", d: "伝わりやすさを13項目でチェック。いまの点数と、上げるヒントが出ます。", who: "社長：読んで直す" },
            { n: "04", t: "載せる", d: "自社のホームページへ。載せ方は1ステップずつ案内します。", who: "社長：載せる" },
          ].map((s) => (
            <li key={s.n} style={{ background: "#fff", padding: "8mm 6mm", listStyle: "none" }}>
              <span className="num" style={{ fontSize: "30pt" }}>{s.n}</span>
              <b style={{ display: "block", fontSize: "18pt", marginTop: "1mm" }}>{s.t}</b>
              <p style={{ fontSize: "13pt", lineHeight: 1.8, marginTop: "3mm", minHeight: "30mm" }}>{s.d}</p>
              <span style={{ display: "inline-block", marginTop: "2mm", fontSize: "11pt", fontWeight: 700, border: "1px solid #1e4f7c", color: "#1e4f7c", borderRadius: "999px", padding: "1mm 3mm" }}>{s.who}</span>
            </li>
          ))}
        </ol>
        <div style={{ marginTop: "9mm", maxWidth: "190mm" }}>
          <Shiori mood="point" line="わからない質問は飛ばしてかまいません。足りないところは、あとで私から聞き返しますね。" size={24} />
        </div>
        <Folio n={4} />
      </section>

      {/* 5. 強み */}
      <section className="sheet">
        <p className="kicker">ほかにない、3つの支え</p>
        <h2 className="h">製造業のことを知っている案内役が、毎月そばに。</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: "6mm", marginTop: "10mm" }}>
          <div className="box" style={{ background: "#1e4f7c", color: "#f7f4ec", border: "none", padding: "9mm", minHeight: "100mm" }}>
            <p style={{ fontSize: "13pt", fontWeight: 700, opacity: 0.85 }}>{SERVICE_NAME}独自の</p>
            <b style={{ display: "block", fontSize: "17pt" }}>製造業データベース</b>
            <p style={{ marginTop: "4mm" }}>
              <span style={{ fontFamily: "var(--font-barlow)", fontSize: "44pt", fontWeight: 700, color: "#e9b53b" }}>{db.total.toLocaleString("ja-JP")}</span>
              <span style={{ fontSize: "17pt", fontWeight: 700 }}> 件</span>
            </p>
            <p style={{ fontSize: "12.5pt", lineHeight: 1.75, marginTop: "1mm", opacity: 0.92 }}>{db.industries}業種の悩み、発注する人の疑問、依頼先を決める理由。質問づくり・記事の案・AIの点検に使い、毎週更新しています（{asOf()}時点）。</p>
          </div>
          <div className="box" style={{ padding: "8mm" }}>
            <b style={{ fontSize: "18pt" }}>AIOのチェック</b>
            <p style={{ fontSize: "13pt", lineHeight: 1.8, marginTop: "3mm" }}>AIにも人にも伝わるかを13項目で確かめ、記事に「いまの点数（100点満点）」と、点数を上げるヒントを出します。</p>
          </div>
          <div className="box" style={{ padding: "8mm" }}>
            <b style={{ fontSize: "18pt" }}>うそを書かない仕組み</b>
            <p style={{ fontSize: "13pt", lineHeight: 1.8, marginTop: "3mm" }}>答えにない実績や数字は書かないようAIに指示し、別のAIが点検。最後は社長が読んで、直してから載せます。</p>
          </div>
        </div>
        <Folio n={5} />
      </section>

      {/* 6. 続ける */}
      <section className="sheet">
        <p className="kicker">続けられる仕組み</p>
        <h2 className="h">1本で終わらせない。毎月の積み重ねが、資産になる。</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "6mm", marginTop: "10mm" }}>
          {[
            { t: "毎月のしおり通信", d: "書いた本数、AIOのチェックの点数、検索での見られ方を、毎月1日にメールでお届けします。" },
            { t: "スタンプ帳とすごろく", d: "書くたびに進むので、忙しい月でも「次の一歩」がひと目でわかります。" },
            { t: "お問い合わせの記録", d: "記事を見て来た相談を、どこで知ったか（AI・検索・紹介）と一緒に残し、手応えを数字で確かめます。" },
          ].map((x, i) => (
            <div key={x.t} className="box" style={{ padding: "9mm 8mm", minHeight: "72mm" }}>
              <span className="num" style={{ fontSize: "22pt" }}>{String(i + 1).padStart(2, "0")}</span>
              <b style={{ display: "block", fontSize: "18pt", marginTop: "1mm" }}>{x.t}</b>
              <p style={{ fontSize: "13pt", lineHeight: 1.8, marginTop: "3mm" }}>{x.d}</p>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "9mm", maxWidth: "190mm" }}>
          <Shiori mood="cheer" line="ちょっと厳しめに、でもずっと伴走します。今月の1本、いっしょに仕上げましょう。" size={24} />
        </div>
        <Folio n={6} />
      </section>

      {/* 7. 料金・FAQ */}
      <section className="sheet">
        <p className="kicker">料金とよくある質問</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.25fr", gap: "10mm", marginTop: "4mm" }}>
          <div>
            <div className="box" style={{ padding: "9mm", borderTop: "5px solid #1e4f7c" }}>
              <p style={{ fontSize: "12pt", fontWeight: 700 }}>月額</p>
              <p>
                <span style={{ fontFamily: "var(--font-barlow)", fontSize: "46pt", fontWeight: 700, color: "#1e4f7c" }}>55,000</span>
                <span style={{ fontSize: "16pt", fontWeight: 900 }}> 円</span>
                <span style={{ fontSize: "13pt" }}>（税込）</span>
              </p>
              <p style={{ fontSize: "13pt", fontWeight: 700 }}>税抜 50,000円</p>
              <p style={{ fontSize: "12.5pt", lineHeight: 1.8 }}>{PRICE_LABEL}</p>
              <ul style={{ marginTop: "4mm", fontSize: "13pt", lineHeight: 1.9, paddingLeft: "5mm", listStyle: "disc" }}>
                <li>はじめての方は7日間のお試しつき（7日目までに解約すれば0円。8日目から自動で有料になり、前日にメールでお知らせします）</li>
                <li>お支払いはクレジットカード（毎月自動更新）</li>
                <li>解約はマイページからいつでも</li>
              </ul>
            </div>
          </div>
          <dl style={{ display: "grid", gap: "4mm" }}>
            {faq.map((f) => (
              <div key={f.q} style={{ borderBottom: "1px solid #d8d2c4", paddingBottom: "3.5mm" }}>
                <dt style={{ fontSize: "14.5pt", fontWeight: 900 }}>Q. {f.q}</dt>
                <dd style={{ fontSize: "12.5pt", lineHeight: 1.75, marginTop: "1.5mm" }}>{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Folio n={7} />
      </section>

      {/* 8. 始め方 */}
      <section className="sheet">
        <p className="kicker">始め方</p>
        <h2 className="h">まずは30秒、ためしてみてください。</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "10mm", marginTop: "8mm", alignItems: "start" }}>
          <ol style={{ display: "grid", gap: "4mm", listStyle: "none" }}>
            {[
              { t: "登録なしで、30秒ためす", d: "会社のことを3つと、質問に1つ答えると、記事の書き出しができます。", link: true },
              { t: "お申し込み", d: "会社名とメールアドレスで始められます。" },
              { t: "最初の1本をいっしょに", d: "しおりの質問に答えて、最初の記事を仕上げ、ホームページに載せます。" },
            ].map((s, i) => (
              <li key={s.t} className="box" style={{ display: "flex", gap: "5mm", padding: "6mm" }}>
                <span className="num" style={{ fontSize: "24pt", lineHeight: 1 }}>{i + 1}</span>
                <span>
                  <b style={{ display: "block", fontSize: "17pt" }}>{s.t}</b>
                  <span style={{ display: "block", fontSize: "13pt", lineHeight: 1.7, marginTop: "1mm" }}>{s.d}</span>
                  {"link" in s && (
                    <a href={`${SITE_URL}/try`} style={{ display: "inline-block", marginTop: "2mm", background: "#1e4f7c", color: "#fff", fontWeight: 900, fontSize: "12.5pt", padding: "1.5mm 5mm", borderRadius: "1.5mm", textDecoration: "none" }}>
                      ここを押して、30秒ためす（{SITE_URL.replace(/^https?:\/\//, "")}/try）
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ol>
          <div>
            <Shiori mood="bow" line="ここまで読んでくださって、ありがとうございます。あなたの仕事の話、聞かせてください。" size={30} />
            <div style={{ marginTop: "8mm", fontSize: "11pt", lineHeight: 1.8, borderTop: "1px solid #d8d2c4", paddingTop: "4mm" }}>
              <b style={{ fontSize: "13pt" }}>運営</b>
              <br />
              {COMPANY.name}
              <br />
              〒{COMPANY.postalCode} {COMPANY.address}
              <br />
              お問い合わせ：{COMPANY.email}
              <br />
              {SITE_URL.replace(/^https?:\/\//, "")}
            </div>
          </div>
        </div>
        <Folio n={8} />
      </section>
    </div>
  );
}
