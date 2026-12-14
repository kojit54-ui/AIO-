// WordPress のアプリケーションパスワードを、DBに入れる前に暗号にする（AES-256-GCM）。
// 鍵はサーバーの環境変数 WORDPRESS_SECRET_KEY（32バイトを base64）だけにある。画面・ログには出さない。

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function key(): Buffer {
  const raw = process.env.WORDPRESS_SECRET_KEY ?? "";
  const k = Buffer.from(raw, "base64");
  if (k.length !== 32) throw new Error("wordpress_secret_key_missing");
  return k;
}

export function sealSecret(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), enc.toString("base64")].join(".");
}

export function openSecret(sealed: string): string {
  const [v, iv, tag, enc] = sealed.split(".");
  if (v !== "v1" || !iv || !tag || !enc) throw new Error("wordpress_secret_broken");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(enc, "base64")), d.final()]).toString("utf8");
}

/** 有料オプションとして出すまでは止めておく。WORDPRESS_POSTING=on と鍵がそろったときだけ動く */
export function wordpressEnabled(): boolean {
  return process.env.WORDPRESS_POSTING === "on" && Buffer.from(process.env.WORDPRESS_SECRET_KEY ?? "", "base64").length === 32;
}
