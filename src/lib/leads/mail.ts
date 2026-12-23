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
export const LEAD_DOC_PAGES = 8;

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

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const C = { paper: "#f7f4ec", ink: "#1f2a33", ai: "#1e4f7c", brass: "#e9b53b", muted: "#5b6570", line: "#d8d2c4" };

function footerLines(links: LeadLinks): string[] {
  return [
    `${SERVICE_NAME}（運営：${COMPANY.name}）`,
    `〒${COMPANY.postalCode} ${COMPANY.address}`,
    `お問い合わせ：${COMPANY.email}`,
    `このメールの配信を止める：${links.unsubscribeUrl}`,
  ];
}

function render(o: { subject: string; greeting: string; shiori: string; blocks: Block[]; cta?: { label: string; url: string; note?: string }; ctaFirst?: boolean; links: LeadLinks }): LeadMail {
  const t: string[] = [o.greeting, "", o.shiori];
  if (o.cta && o.ctaFirst) t.push("", `→ ${o.cta.label}`, o.cta.url, ...(o.cta.note ? [o.cta.note] : []));
  for (const b of o.blocks) {
    t.push("");
    if (b.heading) t.push(`■ ${b.heading}`);
    for (const p of b.paragraphs ?? []) t.push(p);
    for (const l of b.links ?? []) t.push(`・${l.label}${l.note ? `（${l.note}）` : ""}`, `  ${l.url}`);
  }
  if (o.cta && !o.ctaFirst) t.push("", `→ ${o.cta.label}`, o.cta.url, ...(o.cta.note ? [o.cta.note] : []));
  t.push("", "――", ...footerLines(o.links));

  const blockHtml = o.blocks
    .map(
      (b) =>
        `<tr><td style="padding:0 24px 16px"><div style="background:#ffffff;border:1px solid ${C.line};padding:18px 20px">` +
        (b.heading ? `<p style="margin:0 0 10px;font-size:16px;font-weight:900;color:${C.ink};border-left:4px solid ${C.ai};padding-left:10px">${esc(b.heading)}</p>` : "") +
        (b.paragraphs ?? []).map((p) => `<p style="margin:0 0 8px;font-size:14px;line-height:1.8">${esc(p)}</p>`).join("") +
        (b.links ?? [])
          .map(
            (l) =>
              `<p style="margin:10px 0 0;font-size:14px;line-height:1.6;border-top:1px dashed ${C.line};padding-top:10px"><a href="${esc(l.url)}" style="color:${C.ai};font-weight:700">${esc(l.label)}</a>${l.note ? `<br><span style="font-size:12px;color:${C.muted}">${esc(l.note)}</span>` : ""}</p>`,
          )
          .join("") +
        `</div></td></tr>`,
    )
    .join("\n");
  const ctaHtml = o.cta
    ? `<tr><td style="padding:4px 24px 20px;text-align:center"><a href="${esc(o.cta.url)}" style="display:inline-block;padding:14px 28px;background:${C.ai};color:#ffffff;font-weight:900;font-size:16px;text-decoration:none;border-radius:6px">${esc(o.cta.label)}</a>${o.cta.note ? `<p style="margin:8px 0 0;font-size:12px;color:${C.muted}">${esc(o.cta.note)}</p>` : ""}</td></tr>`
    : "";
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.subject)}</title></head>
<body style="margin:0;background:${C.paper};font-family:'Hiragino Sans','Yu Gothic UI','Yu Gothic',Meiryo,sans-serif;color:${C.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:12px 24px;border-bottom:3px solid ${C.ai}"><p style="margin:0;font-size:12px;color:${C.muted}">AI時代の、</p><p style="margin:0;font-size:20px;font-weight:900;color:${C.ai}">${SERVICE_NAME}</p></td></tr>
<tr><td style="padding:16px 24px 4px;font-size:14px;line-height:1.7">${esc(o.greeting).replace(/\n/g, "<br>")}</td></tr>
<tr><td style="padding:8px 24px 16px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:bottom;padding-right:10px"><img src="${esc(o.links.appUrl)}/guide/shiori-face.webp" width="52" height="52" alt="しおり" style="border-radius:50%;background:#e8eef5;display:block"></td>
<td style="vertical-align:bottom"><div style="background:#ffffff;border:1px solid ${C.line};border-radius:14px 14px 14px 2px;padding:10px 14px;font-size:14px;line-height:1.7">${esc(o.shiori)}</div><p style="margin:4px 0 0;font-size:11px;color:${C.muted}">しおり（AIOの案内役）</p></td>
</tr></table></td></tr>
${o.ctaFirst ? ctaHtml : ""}
${blockHtml}
${o.ctaFirst ? "" : ctaHtml}
<tr><td style="padding:12px 24px 28px;font-size:11px;line-height:1.7;color:${C.muted};border-top:1px solid ${C.line}">${esc(footerLines(o.links).slice(0, 3).join("\n")).replace(/\n/g, "<br>")}<br><a href="${esc(o.links.unsubscribeUrl)}" style="color:${C.muted}">このメールの配信を止める</a></td></tr>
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
    greeting: `${p.company}\n${p.name} さま`,
    shiori: "資料のご請求、ありがとうございます。AIOの案内役のしおりです。下のボタンから、すぐにご覧いただけます。",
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
    cta: { label: `資料を見る（PDF・${LEAD_DOC_PAGES}ページ）`, url: pdf, note: "スマホでもパソコンでも開けます。A4で印刷して、社内で回覧もできます。" },
    ctaFirst: true,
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
      greeting,
      shiori: "先日は資料をご覧いただき、ありがとうございます。今日は「AIはどんな会社を紹介するのか」を、3本の読みものでお届けします。",
      blocks: [
        {
          heading: "むずかしい技より、仕事の中身",
          paragraphs: ["AIが答えに使うのは、読む人の疑問にまっすぐ答えているページです。できる加工、ロット、納期、断る仕事。社長がいつも電話で話していることが、いちばんの材料になります。"],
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
      greeting,
      shiori: "「質問に答えるだけ」が本当か、ご自分でためしてみませんか。会社のことを3つと、質問に1つ答えるだけで、記事の書き出しができます。",
      blocks: [
        {
          heading: "ためせること",
          paragraphs: ["・しおりの質問に1つ答えると、AIが記事の書き出しを作ります", "・声で答えることもできます", "・登録もお支払いの情報も要りません"],
        },
      ],
      cta: { label: "30秒でためす", url: `${a}/try`, note: "スマホでも使えます。" },
      links,
    });
  }
  return render({
    subject: `料金と、始めるまでの流れ｜${SERVICE_NAME}`,
    greeting,
    shiori: "最後のヒントは、料金と始め方です。わからないことがあれば、このメールにそのまま返信してください。",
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
  return render({
    subject: `えらばれ便り ${m}月${d < 16 ? "前半" : "後半"}号｜新しい読みもの${columns.length}本`,
    greeting: `${p.company}\n${p.name} さま`,
    shiori: "AIOの案内役のしおりです。この半月に出た読みものから、ホームページづくりに役立つものをお届けします。",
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
