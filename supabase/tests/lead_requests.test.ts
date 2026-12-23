// 資料請求（lead_requests）の権限と入力の制約のテスト。画面（anon・authenticated）からは読めない・書けない。
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const dir = new URL("../migrations/", import.meta.url);
const sql = (f: string | URL) => readFileSync(f, "utf8");
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(sql(new URL("./auth_stub.sql", import.meta.url)));
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) await db.exec(sql(new URL(f, dir)));
  // 何度流しても同じ結果
  await db.exec(sql(new URL("20261223090000_lead_requests.sql", dir)));
}, 60_000);

describe("資料請求", () => {
  it("サーバー（テーブルの持ち主）は書ける。同じメールは1行", async () => {
    await db.exec("insert into public.lead_requests (email, company, name, mail_opt_in) values ('a@example.co.jp', 'A社', '山田', true)");
    await expect(db.exec("insert into public.lead_requests (email, company, name) values ('a@example.co.jp', 'B社', '佐藤')")).rejects.toThrow();
  });
  it("大文字のメール・決まりにない人数・おかしな来た場所は入らない", async () => {
    await expect(db.exec("insert into public.lead_requests (email, company, name) values ('B@example.co.jp', 'B社', '佐藤')")).rejects.toThrow();
    await expect(db.exec("insert into public.lead_requests (email, company, name, employees) values ('c@example.co.jp', 'C社', '鈴木', '100')")).rejects.toThrow();
    await expect(db.exec("insert into public.lead_requests (email, company, name, source) values ('d@example.co.jp', 'D社', '田中', '<x>')")).rejects.toThrow();
  });
  it("ログインした人も、していない人も、読めない・書けない", async () => {
    for (const role of ["authenticated", "anon"]) {
      await expect(
        db.transaction(async (tx) => {
          await tx.exec(`set local role ${role}`);
          return tx.query("select email from public.lead_requests");
        }),
      ).rejects.toThrow();
      await expect(
        db.transaction(async (tx) => {
          await tx.exec(`set local role ${role}`);
          return tx.query("insert into public.lead_requests (email, company, name) values ('e@example.co.jp', 'E社', '伊藤')");
        }),
      ).rejects.toThrow();
    }
  });
});
