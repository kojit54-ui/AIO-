// 書き出し。本文は構造化ブロックで持ち、HTMLは書き出し時に生成する。
// 生成するタグは h2 / h3 / p / ul / ol / li だけ。文字列はすべてエスケープする。

import type { Block } from "@/types/domain";

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function blocksToHtml(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
          return `<h${b.level}>${escapeHtml(b.text)}</h${b.level}>`;
        case "paragraph":
          return `<p>${escapeHtml(b.text)}</p>`;
        case "list": {
          const tag = b.ordered ? "ol" : "ul";
          const items = b.items.map((i) => `  <li>${escapeHtml(i)}</li>`).join("\n");
          return `<${tag}>\n${items}\n</${tag}>`;
        }
      }
    })
    .join("\n");
}

export function blocksToPlainText(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
          return b.text;
        case "paragraph":
          return b.text;
        case "list":
          return b.items.map((i, n) => (b.ordered ? `${n + 1}. ${i}` : `・${i}`)).join("\n");
      }
    })
    .join("\n\n");
}

/**
 * 見出しが分かるふつうの文（メモ帳やメールに貼る用）。大見出しは「■」、小見出しは「・」をつける
 * （2026-12-13「本文」をコピーすると見出しがふつうの行になり、区別がつかなかった）
 */
export function blocksToMarkedText(blocks: Block[]): string {
  return blocks
    .map((b) => {
      if (b.type === "heading") return b.level === 2 ? `■ ${b.text}` : `▼ ${b.text}`;
      if (b.type === "paragraph") return b.text;
      return b.items.map((i, n) => (b.ordered ? `${n + 1}. ${i}` : `・${i}`)).join("\n");
    })
    .join("\n\n");
}

/**
 * 検索結果に出る短い説明（メタディスクリプション）。本文の最初の段落から、120字までで文の終わりで切る。
 * AIは使わない（本文に書いてあることだけ）
 */
export function metaDescription(blocks: Block[], max = 120): string {
  const first = blocks.find((b) => b.type === "paragraph" && b.text.trim());
  const text = first && first.type === "paragraph" ? first.text.replace(/\s+/g, " ").trim() : "";
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  const cut = chars.slice(0, max).join("");
  const end = cut.lastIndexOf("。");
  return end >= 40 ? cut.slice(0, end + 1) : `${chars.slice(0, max - 1).join("")}…`;
}
