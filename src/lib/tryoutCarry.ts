// 30秒でためす（/try）で入れた会社のことを、ログインしたあとのヒアリングで使う（2026-11-03）。
// 本人が「覚えておく」を選んだときだけ、このブラウザの中にだけ置く（サーバーには送らない）。7日で使えなくなる。

const KEY = "tryout:carry";
const DAYS = 7;

export interface TryCarry {
  company: string;
  region: string;
  job: string;
  story: string;
  at: number;
}

export function saveTryCarry(v: Omit<TryCarry, "at">): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...v, at: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function loadTryCarry(now = Date.now()): TryCarry | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<TryCarry>;
    if (typeof v.at !== "number" || now - v.at > DAYS * 24 * 3600_000) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    const s = (x: unknown) => (typeof x === "string" ? x.slice(0, 400) : "");
    return { company: s(v.company), region: s(v.region), job: s(v.job), story: s(v.story), at: v.at };
  } catch {
    return null;
  }
}

export function clearTryCarry() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // 消せなくても7日で使えなくなる
  }
}

// 2026-12-27 入口ページの作り直し（案A「その場で1問」）：最初の画面の質問カードで答えた内容を、/try へ引き継ぐ。
// アドレス（URL）に載せると、アクセスの記録や解析に社名や答えが残るので、このタブの中（sessionStorage）だけで渡す。
// 読んだらすぐ消す。サーバーには送らない（書き出しを作るときに /api/try へ送るのは、本人が押した時だけ）。
const HERO_KEY = "tryout:hero";
const HERO_MAX_MS = 10 * 60_000;

export type HeroAnswer = Omit<TryCarry, "at">;

export function saveHeroAnswer(v: HeroAnswer, now = Date.now()): boolean {
  try {
    window.sessionStorage.setItem(HERO_KEY, JSON.stringify({ ...v, at: now }));
    return true;
  } catch {
    return false;
  }
}

/** 引き継ぎを1回だけ読む。読んだら消す。古い物（10分より前）と、何も入っていない物は使わない（会社の3つは空でもよい。/try で聞く） */
export function takeHeroAnswer(now = Date.now()): HeroAnswer | null {
  try {
    const raw = window.sessionStorage.getItem(HERO_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(HERO_KEY);
    const v = JSON.parse(raw) as Partial<TryCarry>;
    if (typeof v.at !== "number" || now - v.at > HERO_MAX_MS || v.at > now + 60_000) return null;
    const s = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
    const out = { company: s(v.company, 60), region: s(v.region, 60), job: s(v.job, 60), story: s(v.story, 400) };
    return out.company || out.region || out.job || out.story ? out : null;
  } catch {
    return null;
  }
}
