import { describe, expect, it } from "vitest";
import { publishPackage, publishPackageSubject } from "./publishPackage";

describe("publishPackage", () => {
  const text = publishPackage({ title: "筐体を1台だけ", description: "1台から作れます。", body: "■ 見出し\n\n本文です。", company: "諏訪板金" });
  it("受け取った人がログインせずに載せられるよう、タイトル・説明文・本文と載せ方が全部入る", () => {
    expect(text).toContain("【タイトル】\n筐体を1台だけ");
    expect(text).toContain("【説明文】\n1台から作れます。");
    expect(text).toContain("【本文】\n■ 見出し\n\n本文です。");
    expect(text).toContain("URL");
    expect(text).not.toMatch(/ログイン/);
    expect(text.startsWith("諏訪板金の")).toBe(true);
  });
  it("見出しの印の説明が blocksToMarkedText の印とそろう", () => {
    expect(text).toContain("■");
    expect(text).toContain("▼");
  });
  it("件名にタイトルが入る", () => {
    expect(publishPackageSubject("筐体")).toBe("ブログに載せてください：筐体");
  });
});
