// サービス資料のPDFと表紙の画像を作る（docs/DECISIONS.md 2026-12-23）。
// 使い方：npm run dev で開発の画面を立ち上げてから `node scripts/shiryo/make-pdf.mjs`（別のアドレスなら第1引数に）。
// /shiryo/document を印刷して public/shiryo/aio-erabare-guide.pdf に、1ページ目を public/shiryo/cover.jpg にする。
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");

const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1123, height: 794 } });
await page.goto(`${base}/shiryo/document`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.emulateMedia({ media: "print" });
await page.pdf({ path: "public/shiryo/aio-erabare-guide.pdf", format: "A4", landscape: true, printBackground: true, preferCSSPageSize: true });
const first = page.locator(".sheet").first();
await first.screenshot({ path: "public/shiryo/cover.jpg", type: "jpeg", quality: 82 });
await browser.close();
console.log("public/shiryo/aio-erabare-guide.pdf と cover.jpg を作りました");
