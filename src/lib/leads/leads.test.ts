// 資料請求（/shiryo）の入力の検査と、そのあとのメールの送る日・中身（docs/DECISIONS.md 2026-12-23）。
import { describe, expect, it } from "vitest";
import { COLUMNS } from "@/lib/column";
import { normalizeLead, normalizeSourceTag } from "./form";
import { LEAD_DOC_PATH, adminNoticeMail, digestColumns, digestMail, documentMail, jstDate, nextLeadMail, stepMail, type LeadState } from "./mail";
import { leadUnsubscribeSig, verifyLeadUnsubscribe } from "./sign";

const links = { appUrl: "https://aio-erabare.jp", unsubscribeUrl: "https://aio-erabare.jp/api/leads/unsubscribe?u=x&s=y" };
const who = { name: "山田 太郎", company: "山田精工株式会社" };
// 2026-12-23 10:00 JST に申し込み
const base: LeadState = { createdAt: "2026-12-23T01:00:00Z", mailOptIn: true, unsubscribedAt: null, step: 0, lastMailedAt: "2026-12-23T01:00:00Z", lastDigestOn: null };
const at = (jst: string) => new Date(`${jst}+09:00`);

describe("資料請求の入力", () => {
  it("会社名・お名前・メールは必須。画面の上から順に、足りない欄の名前を返す", () => {
    expect(normalizeLead({})).toEqual({ ok: false, field: "company" });
    expect(normalizeLead({ email: "x", company: "A", name: "B" })).toEqual({ ok: false, field: "email" });
    expect(normalizeLead({ email: "a@example.co.jp", company: " ", name: "B" })).toEqual({ ok: false, field: "company" });
    expect(normalizeLead({ email: "a@example.co.jp", company: "A社", name: "" })).toEqual({ ok: false, field: "name" });
  });
  it("そろえる：メールは小文字、長すぎる文は切る、人数は決まった値だけ、同意は true のときだけ", () => {
    const r = normalizeLead({ email: " Yamada@Example.co.jp ", company: "山田精工", name: "山田", employees: "100", interest: "あ".repeat(400), mailOptIn: "yes" });
    expect(r.ok && r.value).toMatchObject({ email: "yamada@example.co.jp", employees: null, mailOptIn: false, source: "shiryo" });
    expect(r.ok && r.value.interest.length).toBe(300);
    const ok = normalizeLead({ email: "a@example.co.jp", company: "A", name: "B", employees: "2-9", mailOptIn: true, source: "welcome-hero" });
    expect(ok.ok && ok.value).toMatchObject({ employees: "2-9", mailOptIn: true, source: "welcome-hero" });
  });
  it("どこから来たかは英数字と - _ だけ", () => {
    expect(normalizeSourceTag("<script>")).toBe("shiryo");
    expect(normalizeSourceTag("LP_Final")).toBe("lp_final");
  });
});

describe("いつ送るか", () => {
  it("同意していない人・止めた人には送らない", () => {
    expect(nextLeadMail({ ...base, mailOptIn: false }, at("2026-12-30T10:00:00"))).toBeNull();
    expect(nextLeadMail({ ...base, unsubscribedAt: "2026-12-24T00:00:00Z" }, at("2026-12-30T10:00:00"))).toBeNull();
  });
  it("ヒントは2日後・5日後・9日後。その日が来るまでは送らない", () => {
    expect(nextLeadMail(base, at("2026-12-24T10:00:00"))).toBeNull();
    expect(nextLeadMail(base, at("2026-12-25T10:00:00"))).toEqual({ kind: "step", index: 0 });
    expect(nextLeadMail({ ...base, step: 1, lastMailedAt: "2026-12-25T01:00:00Z" }, at("2026-12-27T10:00:00"))).toBeNull();
    expect(nextLeadMail({ ...base, step: 1, lastMailedAt: "2026-12-25T01:00:00Z" }, at("2026-12-28T10:00:00"))).toEqual({ kind: "step", index: 1 });
    expect(nextLeadMail({ ...base, step: 2, lastMailedAt: "2026-12-28T01:00:00Z" }, at("2027-01-01T10:00:00"))).toEqual({ kind: "step", index: 2 });
  });
  it("同じ日に2通は送らない（何度呼ばれても）", () => {
    expect(nextLeadMail({ ...base, lastMailedAt: "2026-12-25T01:00:00Z" }, at("2026-12-25T18:00:00"))).toBeNull();
  });
  it("ヒントのあとは、毎月1日と16日に「えらばれ便り」。同じ日に2回は送らない", () => {
    const done = { ...base, step: 3, lastMailedAt: "2027-01-01T01:00:00Z" };
    expect(nextLeadMail(done, at("2027-01-10T10:00:00"))).toBeNull();
    expect(nextLeadMail(done, at("2027-01-16T10:00:00"))).toEqual({ kind: "digest", today: "2027-01-16" });
    expect(nextLeadMail({ ...done, lastDigestOn: "2027-01-16" }, at("2027-01-16T10:00:00"))).toBeNull();
  });
  it("日本時間の日付で数える", () => {
    expect(jstDate("2026-12-31T15:30:00Z")).toBe("2027-01-01");
  });
});

describe("メールの中身", () => {
  it("資料のメール：資料のリンク・送り主の住所・止めるリンクが入る。同意した人にだけ、このあと届くメールを書く", () => {
    const m = documentMail({ ...who, mailOptIn: true }, links);
    expect(m.text).toContain(`${links.appUrl}${LEAD_DOC_PATH}`);
    expect(m.text).toContain("東京都中央区日本橋浜町");
    expect(m.text).toContain(links.unsubscribeUrl);
    expect(m.html).toContain(links.unsubscribeUrl.replace(/&/g, "&amp;"));
    expect(m.text).toContain("このあと届くメール");
    expect(documentMail({ ...who, mailOptIn: false }, links).text).not.toContain("このあと届くメール");
  });
  it("ヒント3通はどれも中身があり、読みもののリンクは公開済みの記事を指す", () => {
    for (const i of [0, 1, 2]) {
      const m = stepMail(i, who, links);
      expect(m.subject.length).toBeGreaterThan(5);
      expect(m.text).toContain(links.unsubscribeUrl);
    }
    const urls = [...stepMail(0, who, links).text.matchAll(/\/column\/([a-z0-9-]+)/g)].map((x) => x[1]);
    expect(urls.length).toBe(3);
    for (const slug of urls) expect(COLUMNS.some((c) => c.slug === slug)).toBe(true);
  });
  it("料金のメール：受付前は申し込みに誘わず、受付中は申し込みへ", () => {
    expect(stepMail(2, who, links).text).toContain("準備中");
    expect(stepMail(2, who, { ...links, signupOpen: true }).text).toContain("/signup");
  });
  it("外向けのメールに「無料（既存のお客様）」や売上の約束、絵文字を書かない", () => {
    const all = [documentMail({ ...who, mailOptIn: true }, links), stepMail(0, who, links), stepMail(1, who, links), stepMail(2, who, links)];
    for (const m of all) {
      expect(m.text).not.toMatch(/既存のお客様|売上が上がり|必ず紹介/);
      expect(m.text).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
  it("名前に < > が入っても、HTMLに混ざらない", () => {
    const m = documentMail({ name: "<b>x</b>", company: "A", mailOptIn: true }, links);
    expect(m.html).not.toContain("<b>x</b>");
  });
  it("えらばれ便り：前に送った日より後に出た読みものだけ。無ければ送らない", () => {
    const now = at("2027-01-16T10:00:00");
    const cols = digestColumns("2027-01-01", now);
    for (const c of cols) expect(c.published > "2027-01-01" && c.published <= "2027-01-16").toBe(true);
    expect(cols.length).toBeLessThanOrEqual(5);
    expect(digestMail([], "2027-01-16", who, links)).toBeNull();
    const some = COLUMNS.slice(0, 2);
    expect(digestMail(some, "2027-01-16", who, links)?.subject).toContain("1月後半号");
  });
  it("運営への知らせには、入力の中身と一覧のリンク", () => {
    const m = adminNoticeMail({ ...who, email: "a@example.co.jp", industry: "", employees: null, interest: "", source: "shiryo", mailOptIn: true }, links.appUrl);
    expect(m.text).toContain("/admin/leads");
    expect(m.subject).toContain("山田精工株式会社");
  });
});

describe("配信を止めるリンク", () => {
  const env = { NEWSLETTER_SECRET: "s3cret" };
  it("署名が合うときだけ止められる。鍵が無ければ止められない", () => {
    const sig = leadUnsubscribeSig("abc", env);
    expect(verifyLeadUnsubscribe("abc", sig, env)).toBe(true);
    expect(verifyLeadUnsubscribe("abd", sig, env)).toBe(false);
    expect(verifyLeadUnsubscribe("abc", sig, {})).toBe(false);
  });
});
