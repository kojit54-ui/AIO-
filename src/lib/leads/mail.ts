// 資料請求をくれた人へのメール（docs/DECISIONS.md 2026-12-23）。いつ・何を送るかと、メールの中身。
// - すぐ：資料のお届け（受け取りを選ばなかった人にも、この1通だけは送る）
// - 2日後・5日後・9日後：使い方のヒント3通（AIに紹介される会社が書いていること → 30秒でためす → 料金と始め方）
// - そのあと：毎月1日と16日に「えらばれ便り」（新しく出た読みもの）。新しい読みものが無ければ送らない
// 1日に2通は送らない。外向けなのでブランドの見た目（生成り・藍・罫線、絵文字なし）。売上や紹介は約束しない（docs/AIO.md）。
// 特定電子メール法：送り主・住所・問い合わせ先・止めるリンクを必ず入れる。

import { COMPANY, PRICE_LABEL } from "@/lib/about";
import { SERVICE_NAME } from "@/lib/brand";
import { findColumn, newestColumns, type Column } from "@/lib/column";

export const LEAD_DOC_PATH = "/shiryo/aio-erabare-guide.pdf";
export const LEAD_DOC_PAGES = 10;

/** 資料のあとに送るヒントの日（申し込みの日を0日目、日本時間の暦で数える） */
export const LEAD_STEP_DAYS = [2, 5, 9] as const;
/** えらばれ便りを送る日（日本時間の日付） */
export const LEAD_DIGEST_DAYS = [1, 16] as const;
export const LEAD_DIGEST_MAX = 5;

export interface LeadState {
  createdAt: string;
  mailOptIn: boolean;
  unsubscribedAt: string | null;
  /** 送ったヒントの数（0〜3） */
  step: number;
  lastMailedAt: string | null;
  /** 最後にえらばれ便りを送った日（YYYY-MM-DD、日本時間） */
  lastDigestOn: string | null;
}

export type LeadMailKind = { kind: "step"; index: number } | { kind: "digest"; today: string };

/** 日本時間の日付（YYYY-MM-DD） */
export function jstDate(d: Date | string): string {
  return new Date(new Date(d).getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** いま送るメール。送らないなら null */
export function nextLeadMail(s: LeadState, now: Date = new Date()): LeadMailKind | null {
  if (!s.mailOptIn || s.unsubscribedAt) return null;
  const today = jstDate(now);
  if (s.lastMailedAt && jstDate(s.lastMailedAt) === today) return null;
  if (s.step < LEAD_STEP_DAYS.length) {
    return daysBetween(jstDate(s.createdAt), today) >= LEAD_STEP_DAYS[s.step] ? { kind: "step", index: s.step } : null;
  }
  const day = Number(today.slice(8, 10));
  if (!(LEAD_DIGEST_DAYS as readonly number[]).includes(day) || s.lastDigestOn === today) return null;
  return { kind: "digest", today };
}

/** えらばれ便りに載せる読みもの：前に送った日（無ければ15日前）より後に出たもの。新しい順に最大5本 */
export function digestColumns(lastDigestOn: string | null, now: Date = new Date()): Column[] {
  const today = jstDate(now);
  const since = lastDigestOn ?? new Date(Date.parse(today) - 15 * 86_400_000).toISOString().slice(0, 10);
  return newestColumns(now)
    .filter((c) => c.published > since && c.published <= today)
    .slice(0, LEAD_DIGEST_MAX);
}

export interface LeadMail {
  subject: string;
  text: string;
  html: string;
}

export interface LeadLinks {
  appUrl: string;
  unsubscribeUrl: string;
  /** 申し込みを受け付けているか（NEXT_PUBLIC_SIGNUP_OPEN） */
  signupOpen?: boolean;
}

interface Block {
  heading?: string;
  paragraphs?: string[];
  links?: { label: string; url: string; note?: string }[];
}

/** 会話の1行。しおり（案内役）と源さん（ベテランの職人。読む社長の代わりに聞く役） */
interface Line {
  who: "shiori" | "gen";
  text: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const C = { paper: "#f7f4ec", ink: "#1f2a33", ai: "#1e4f7c", aiDark: "#13324f", brass: "#e9b53b", brassInk: "#8a5f00", mark: "#f6e3a8", muted: "#5b6570", line: "#d8d2c4" };
const CAST = {
  shiori: { name: "しおり", color: C.ai, img: "/mail/shiori.png", profile: "AIOの案内役。社長の話を聞いて、記事にするお手伝いをしています。" },
  gen: { name: "源さん", color: C.brassInk, img: "/mail/gen.png", profile: "ベテランの職人。ホームページのことは、しおりに聞きながら勉強中。" },
} as const;

function footerLines(links: LeadLinks): string[] {
  return [
    `${SERVICE_NAME}（運営：${COMPANY.name}）`,
    `〒${COMPANY.postalCode} ${COMPANY.address}`,
    `お問い合わせ：${COMPANY.email}`,
    `このメールの配信を止める：${links.unsubscribeUrl}`,
  ];
}

/** 押しやすい大きなボタン（右と下に濃い影の線。冊子のメルマガにならう） */
function buttonHtml(cta: { label: string; url: string; note?: string }): string {
  return (
    `<tr><td style="padding:8px 24px 22px;text-align:center">` +
    `<a href="${esc(cta.url)}" style="display:inline-block;padding:15px 34px;background:${C.ai};color:#ffffff;font-weight:900;font-size:16px;line-height:1.4;text-decoration:none;border-radius:6px;border-right:4px solid ${C.aiDark};border-bottom:4px solid ${C.aiDark}">${esc(cta.label)}</a>` +
    (cta.note ? `<p style="margin:10px 0 0;font-size:12px;line-height:1.6;color:${C.muted}">${esc(cta.note)}</p>` : "") +
    `</td></tr>`
  );
}

const divider = `<tr><td style="padding:6px 24px"><div style="border-top:1px solid ${C.line};font-size:1px;line-height:1px">&nbsp;</div></td></tr>`;

function render(o: {
  subject: string;
  /** メールの上の帯に出す題 */
  title: string;
  greeting: string;
  talk: Line[];
  /** 会話の前に出す大きな絵（資料の表紙など） */
  hero?: { src: string; href: string; alt: string };
  blocks?: Block[];
  cta?: { label: string; url: string; note?: string };
  ctaFirst?: boolean;
  links: LeadLinks;
}): LeadMail {
  const blocks = o.blocks ?? [];
  const cast = (["shiori", "gen"] as const).filter((w) => o.talk.some((l) => l.who === w));
  const t: string[] = [o.greeting, "", `■ ${o.title.replace(/\n/g, "")}`, ""];
  if (o.cta && o.ctaFirst) t.push(`→ ${o.cta.label}`, o.cta.url, ...(o.cta.note ? [o.cta.note] : []), "");
  for (const l of o.talk) t.push(`${CAST[l.who].name}：${l.text}`);
  for (const b of blocks) {
    t.push("");
    if (b.heading) t.push(`■ ${b.heading}`);
    for (const p of b.paragraphs ?? []) t.push(p);
    for (const l of b.links ?? []) t.push(`・${l.label}${l.note ? `（${l.note}）` : ""}`, `  ${l.url}`);
  }
  if (o.cta && !o.ctaFirst) t.push("", `→ ${o.cta.label}`, o.cta.url, ...(o.cta.note ? [o.cta.note] : []));
  t.push("", "最後までお読みいただき、ありがとうございました。", "このメールに返信すると、運営に届きます。", "", "――", ...footerLines(o.links));

  const a = esc(o.links.appUrl);
  const castHtml =
    `<tr><td style="padding:4px 24px 8px"><p style="margin:0 0 8px;font-size:12px;color:${C.muted};text-align:center">今回のご案内</p>` +
    cast
      .map(
        (w) =>
          `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 6px"><tr>` +
          `<td width="56" style="vertical-align:middle"><img src="${a}${CAST[w].img}" width="48" height="48" alt="${CAST[w].name}" style="display:block;border-radius:50%"></td>` +
          `<td style="vertical-align:middle;font-size:13px;line-height:1.6"><strong style="color:${CAST[w].color}">${CAST[w].name}</strong><br><span style="color:${C.ink}">${esc(CAST[w].profile)}</span></td>` +
          `</tr></table>`,
      )
      .join("") +
    `</td></tr>`;
  const talkHtml =
    `<tr><td style="padding:6px 24px 10px">` +
    o.talk
      .map(
        (l) =>
          `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px"><tr>` +
          `<td width="44" style="vertical-align:top;padding-top:2px"><img src="${a}${CAST[l.who].img}" width="36" height="36" alt="" style="display:block;border-radius:50%"></td>` +
          `<td style="vertical-align:top"><div style="background:#ffffff;border:1px solid ${C.line};border-radius:2px 14px 14px 14px;padding:10px 14px;font-size:15px;line-height:1.8;color:${C.ink}"><strong style="color:${CAST[l.who].color};font-size:13px">${CAST[l.who].name}</strong><br>${esc(l.text)}</div></td>` +
          `</tr></table>`,
      )
      .join("") +
    `</td></tr>`;
  const blockHtml = blocks
    .map(
      (b) =>
        `<tr><td style="padding:0 24px 16px"><div style="background:#ffffff;border:1px solid ${C.line};border-top:4px solid ${C.ai};padding:16px 20px">` +
        (b.heading ? `<p style="margin:0 0 10px;font-size:16px;font-weight:900;color:${C.ink}">${esc(b.heading)}</p>` : "") +
        (b.paragraphs ?? []).map((p) => `<p style="margin:0 0 8px;font-size:14px;line-height:1.8">${esc(p)}</p>`).join("") +
        (b.links ?? [])
          .map(
            (l) =>
              `<p style="margin:10px 0 0;font-size:15px;line-height:1.6;border-top:1px dashed ${C.line};padding-top:10px"><a href="${esc(l.url)}" style="color:${C.ai};font-weight:700">${esc(l.label)}</a>${l.note ? `<br><span style="font-size:12px;color:${C.muted}">${esc(l.note)}</span>` : ""}</p>`,
          )
          .join("") +
        `</div></td></tr>`,
    )
    .join("\n");
  const heroHtml = o.hero
    ? `<tr><td style="padding:8px 24px 6px;text-align:center"><a href="${esc(o.hero.href)}"><img src="${esc(o.hero.src)}" width="380" alt="${esc(o.hero.alt)}" style="display:inline-block;width:100%;max-width:380px;height:auto;border:1px solid ${C.line}"></a></td></tr>`
    : "";
  const ctaHtml = o.cta ? buttonHtml(o.cta) : "";
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.subject)}</title></head>
<body style="margin:0;background:${C.paper};font-family:'Hiragino Sans','Yu Gothic UI','Yu Gothic',Meiryo,sans-serif;color:${C.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.paper}">
<tr><td style="padding:14px 24px 12px;text-align:center;background:#ffffff;border-bottom:4px solid ${C.ai}"><img src="${a}/brand/logo-horizontal.png" width="190" alt="${SERVICE_NAME}" style="display:inline-block;width:190px;height:auto"></td></tr>
<tr><td style="padding:18px 24px 4px;font-size:14px;line-height:1.7">${esc(o.greeting).replace(/\n/g, "<br>")}</td></tr>
<tr><td style="padding:14px 24px 10px;text-align:center"><span style="background:${C.mark};font-size:19px;font-weight:900;line-height:1.9;color:${C.ink};padding:2px 10px">${esc(o.title).replace(/\n/g, "<br>")}</span></td></tr>
${heroHtml}
${o.ctaFirst ? ctaHtml : ""}
${castHtml}
${divider}
${talkHtml}
${blockHtml}
${o.ctaFirst ? "" : ctaHtml}
${divider}
<tr><td style="padding:10px 24px 28px;font-size:12px;line-height:1.8;color:${C.muted}">最後までお読みいただき、ありがとうございました。<br>このメールに返信すると、運営に届きます。<br><br>${esc(footerLines(o.links).slice(0, 3).join("\n")).replace(/\n/g, "<br>")}<br><a href="${esc(o.links.unsubscribeUrl)}" style="color:${C.muted}">このメールの配信を止める</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = t.filter((x, n, all) => !(x === "" && all[n - 1] === "")).join("\n");
  return { subject: o.subject, text, html };
}

const col = (appUrl: string, slug: string) => {
  const c = findColumn(slug);
  return c ? { label: c.title, url: `${appUrl}/column/${c.slug}`, note: c.lead } : null;
};

/** 資料のお届け（申し込みのすぐあと） */
export function documentMail(p: { name: string; company: string; mailOptIn: boolean }, links: LeadLinks): LeadMail {
  const pdf = `${links.appUrl}${LEAD_DOC_PATH}`;
  return render({
    subject: `【${SERVICE_NAME}】資料をお届けします`,
    title: "サービス資料をお届けします",
    greeting: `${p.company}\n${p.name} さま`,
    hero: { src: `${links.appUrl}/shiryo/cover.jpg`, href: pdf, alt: `${SERVICE_NAME} サービス資料の表紙` },
    talk: [
      { who: "shiori", text: "資料のご請求、ありがとうございます。AIOの案内役のしおりです。上のボタンから、すぐにご覧いただけます。" },
      { who: "gen", text: "10ページか。忙しいから、どこを読めばいいか先に教えてくれ。" },
      { who: "shiori", text: "3ページの「頼む人が本当に知りたいこと」と、5ページの「記事がたまるしくみ」の2つだけでも大丈夫です。社長がするのは、質問に答えて、読んで直して、載せるだけです。" },
    ],
    cta: { label: `資料を見る（PDF・${LEAD_DOC_PAGES}ページ）`, url: pdf, note: "スマホでもパソコンでも開けます。A4で印刷して、社内で回覧もできます。" },
    ctaFirst: true,
    blocks: [
      {
        heading: "この資料でわかること",
        paragraphs: [
          "・お客様がAIに相談してから会社を選ぶ時代に、ホームページで何が起きているか",
          "・仕事の話に答えるだけで、毎月の記事がたまっていく仕組み",
          "・料金と、始めるまでの流れ",
        ],
      },
      ...(p.mailOptIn
        ? [{ heading: "このあと届くメール", paragraphs: ["2日後・5日後・9日後に、使い方のヒントを1通ずつお送りします。そのあとは月2回、新しい読みものをお知らせします。いつでも、下のリンクから止められます。"] }]
        : []),
    ],
    links,
  });
}

/** ヒント3通（index 0〜2） */
export function stepMail(index: number, p: { name: string; company: string }, links: LeadLinks): LeadMail {
  const greeting = `${p.company}\n${p.name} さま`;
  const a = links.appUrl;
  if (index === 0) {
    return render({
      subject: "AIに紹介される会社が、ホームページに書いていること",
      title: "AIは、どんな会社を紹介する？",
      greeting,
      talk: [
        { who: "gen", text: "AIに紹介される会社ってのは、何か特別な技でも使ってるのか？" },
        { who: "shiori", text: "むずかしい技より、仕事の中身です。AIが答えに使うのは、読む人の疑問にまっすぐ答えているページなんです。" },
        { who: "gen", text: "中身って、うちの設備の一覧なら載せてるぞ。" },
        { who: "shiori", text: "できる加工、ロット、納期、断る仕事。源さんがいつも電話で話していることが、いちばんの材料になります。くわしくは、この3本にまとめました。" },
      ],
      blocks: [
        {
          heading: "今日の読みもの3本",
          links: [col(a, "what-is-aio"), col(a, "chosen-article"), col(a, "what-to-write")].filter((x): x is NonNullable<typeof x> => !!x).map(({ label, url }) => ({ label, url })),
        },
      ],
      cta: { label: "読みものの一覧を見る", url: `${a}/column` },
      links,
    });
  }
  if (index === 1) {
    return render({
      subject: "登録なしで、記事の書き出しを30秒でためせます",
      title: "「答えるだけ」を、\n30秒でためす",
      greeting,
      talk: [
        { who: "gen", text: "質問に答えるだけで記事になるって言うけど、本当かね。" },
        { who: "shiori", text: "ご自分でためしてみませんか。会社のことを3つと、質問に1つ答えるだけで、記事の書き出しができます。" },
        { who: "gen", text: "登録とか、カードとかは？" },
        { who: "shiori", text: "どちらも要りません。スマホでも使えて、声で答えることもできます。" },
      ],
      cta: { label: "30秒でためす", url: `${a}/try`, note: "登録なし・スマホでも使えます。" },
      links,
    });
  }
  return render({
    subject: `料金と、始めるまでの流れ｜${SERVICE_NAME}`,
    title: "料金と、始めるまでの流れ",
    greeting,
    talk: [
      { who: "gen", text: "で、いくらかかるんだ。途中でやめられるのか？" },
      { who: "shiori", text: "月5万円（税抜）で、はじめての方は7日間のお試しがあります。解約はいつでもできます。くわしくは下にまとめました。" },
      { who: "shiori", text: "わからないことがあれば、このメールにそのまま返信してください。運営に届きます。" },
    ],
    blocks: [
      {
        heading: "料金",
        paragraphs: [`${PRICE_LABEL}。`, "はじめての方は、7日間のお試しがあります。カードを先に登録し、7日目までに解約すれば0円。8日目から自動で有料になり、前日にメールでお知らせします。解約はいつでもできます。"],
      },
      {
        heading: "始めるまで",
        paragraphs: ["1. お申し込み（会社名とメールアドレス）", "2. しおりの質問に答える（声でも文字でも）", "3. できた記事を確かめて、自社のホームページに載せる"],
      },
    ],
    cta: links.signupOpen
      ? { label: "7日間のお試しを始める", url: `${a}/signup` }
      : { label: "料金とよくある質問を見る", url: `${a}/welcome#price`, note: "新規のお申し込みは準備中です。受付を始めるときに、このメールアドレスへお知らせします。" },
    links,
  });
}

/** えらばれ便り（毎月1日・16日）。載せる読みものが無ければ null */
export function digestMail(columns: Column[], today: string, p: { name: string; company: string }, links: LeadLinks): LeadMail | null {
  if (!columns.length) return null;
  const [, m, d] = today.split("-").map(Number);
  const issue = `${m}月${d < 16 ? "前半" : "後半"}号`;
  return render({
    subject: `えらばれ便り ${issue}｜新しい読みもの${columns.length}本`,
    title: `えらばれ便り ${issue}`,
    greeting: `${p.company}\n${p.name} さま`,
    talk: [
      { who: "shiori", text: `AIOの案内役のしおりです。この半月に出た読みものから、ホームページづくりに役立つものを${columns.length}本お届けします。` },
      { who: "gen", text: "全部は読めんから、気になる題だけ開くよ。" },
      { who: "shiori", text: "それでじゅうぶんです。気になった1本から、どうぞ。" },
    ],
    blocks: [{ heading: "新しく出た読みもの", links: columns.map((c) => ({ label: c.title, url: `${links.appUrl}/column/${c.slug}`, note: c.lead })) }],
    cta: { label: "30秒で記事の書き出しをためす", url: `${links.appUrl}/try`, note: "登録なしで使えます。" },
    links,
  });
}

/** 資料請求があったことを、運営に知らせる（中身は管理画面で見る） */
export function adminNoticeMail(p: { company: string; name: string; email: string; industry: string; employees: string | null; interest: string; source: string; mailOptIn: boolean }, appUrl: string): LeadMail {
  const lines = [
    "資料請求がありました。",
    "",
    `会社名：${p.company}`,
    `お名前：${p.name}`,
    `メール：${p.email}`,
    `業種：${p.industry || "（未記入）"}`,
    `人数：${p.employees ?? "（未記入）"}`,
    `気になること：${p.interest || "（未記入）"}`,
    `どこから：${p.source}`,
    `メールの受け取り：${p.mailOptIn ? "受け取る" : "受け取らない"}`,
    "",
    `一覧：${appUrl}/admin/leads`,
  ];
  const text = lines.join("\n");
  return { subject: `【資料請求】${p.company} ${p.name} さま`, text, html: `<pre style="font-family:sans-serif;font-size:14px;white-space:pre-wrap">${esc(text)}</pre>` };
}
