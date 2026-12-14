import { describe, expect, it } from "vitest";
import { factRows, fromCustomerAnswers, numberTokens } from "./autoConfirm";

describe("答えのとおりの数字は、はじめから確認済みにする", () => {
  const answers = ["加工費は1個8,000円から。ふつう3日が目安", "去年は5営業日で届けました。公差は±0.005mm"];
  it("数字と単位を読み取る（全角・カンマも）", () => {
    expect(numberTokens("１個８，０００円から")).toEqual(["1個", "8000円"]);
  });
  it("答えにある数字だけなら確認済み", () => {
    expect(fromCustomerAnswers({ excerpt: "加工費は1個8,000円から", kind: "price" }, answers)).toBe(true);
    expect(fromCustomerAnswers({ excerpt: "5営業日で届けた", kind: "number" }, answers)).toBe(true);
  });
  it("AIが補った数字や、単位の違う数字は確かめてもらう", () => {
    expect(fromCustomerAnswers({ excerpt: "加工費は1個9,000円から", kind: "price" }, answers)).toBe(false);
    expect(fromCustomerAnswers({ excerpt: "3週間で届く", kind: "number" }, answers)).toBe(false);
  });
  it("数字の無いもの・お客様の名前は自動にしない", () => {
    expect(fromCustomerAnswers({ excerpt: "多くの実績があります", kind: "achievement" }, answers)).toBe(false);
    expect(fromCustomerAnswers({ excerpt: "3日", kind: "customer_name" }, answers)).toBe(false);
  });
  it("保存する行に印をつける", () => {
    const rows = factRows([{ excerpt: "3日が目安", kind: "number" }, { excerpt: "年間200件", kind: "number" }], answers);
    expect(rows[0]).toMatchObject({ status: "confirmed", location: { auto: "answers" } });
    expect(rows[1].status).toBeUndefined();
  });
});
