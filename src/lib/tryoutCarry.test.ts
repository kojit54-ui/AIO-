import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearTryCarry, loadTryCarry, saveHeroAnswer, saveTryCarry, takeHeroAnswer } from "./tryoutCarry";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as { window?: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  };
});
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

describe("30秒でためすの内容の引き継ぎ", () => {
  it("覚えて、読み出して、消せる", () => {
    expect(saveTryCarry({ company: "A社", region: "岐阜", job: "加工", story: "うれしかった" })).toBe(true);
    expect(loadTryCarry()?.job).toBe("加工");
    clearTryCarry();
    expect(loadTryCarry()).toBeNull();
  });
  it("7日を過ぎたら使わない", () => {
    saveTryCarry({ company: "A", region: "B", job: "C", story: "D" });
    expect(loadTryCarry(Date.now() + 8 * 24 * 3600_000)).toBeNull();
    expect(store.size).toBe(0);
  });
  it("壊れた中身は使わない", () => {
    store.set("tryout:carry", "{");
    expect(loadTryCarry()).toBeNull();
  });
  it("ブラウザが使えないときは覚えない", () => {
    delete (globalThis as { window?: unknown }).window;
    expect(saveTryCarry({ company: "A", region: "B", job: "C", story: "D" })).toBe(false);
    expect(loadTryCarry()).toBeNull();
  });
});

describe("入口ページの質問カードから /try への引き継ぎ（2026-12-27）", () => {
  const v = { company: "山本製作所", region: "東大阪市", job: "板金・溶接", story: "薄い板を治具で押さえて溶接した" };
  it("1回だけ読めて、読んだら消える", () => {
    expect(saveHeroAnswer(v, 1000)).toBe(true);
    expect(takeHeroAnswer(2000)).toEqual(v);
    expect(takeHeroAnswer(3000)).toBeNull();
  });
  it("10分より前の物と、何も入っていない物は使わない。答えだけでも引き継ぐ", () => {
    saveHeroAnswer(v, 0);
    expect(takeHeroAnswer(11 * 60_000)).toBeNull();
    saveHeroAnswer({ company: " ", region: "", job: "", story: "" }, 0);
    expect(takeHeroAnswer(1000)).toBeNull();
    saveHeroAnswer({ company: "", region: "", job: "", story: v.story }, 0);
    expect(takeHeroAnswer(1000)?.story).toBe(v.story);
  });
  it("長すぎる値は切る", () => {
    saveHeroAnswer({ ...v, story: "あ".repeat(900) }, 0);
    expect(takeHeroAnswer(1)?.story.length).toBe(400);
  });
});
