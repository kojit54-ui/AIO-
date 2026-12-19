// AIがホームページを読めるかの点検（2026-12-19、国内外のAIOサービス調査から取り入れ。docs/COMPETITOR_RESEARCH.md）。
// 海外の計測サービスの多くが「AIの検索用ロボットを止めていないか」を最初に見る。中小企業のサイトは、
// セキュリティの設定や制作会社のひな形で、知らないうちにロボットを止めていることがある。
// ここは画面とサーバーの両方で使う部分（robots.txt の読み方と結果の形）。取りに行く処理は aiReadableServer.ts。

/** 調べるロボット。search はAIの答えに出るかに関わる。training は学習用で、止めていても紹介には直接は関わらない */
export interface AiBot {
  token: string;
  label: string;
  role: "search" | "training";
}

// 名前は各社の公式の説明で確かめた（2026-12-19）。
// OpenAI: OAI-SearchBot が ChatGPT の検索、GPTBot は学習用（developers.openai.com/api/docs/bots）
// Anthropic: Claude-SearchBot が検索、ClaudeBot は学習用（support.claude.com/en/articles/8896518）
// Google: AIによる概要・AIモードは Googlebot。Google-Extended は検索には関わらない
// Microsoft Copilot は Bing の bingbot、Perplexity は PerplexityBot
export const AI_BOTS: AiBot[] = [
  { token: "Googlebot", label: "Google（AIによる概要・AIモード）", role: "search" },
  { token: "OAI-SearchBot", label: "ChatGPT の検索", role: "search" },
  { token: "bingbot", label: "Microsoft Copilot（Bing）", role: "search" },
  { token: "Claude-SearchBot", label: "Claude の検索", role: "search" },
  { token: "PerplexityBot", label: "Perplexity（AI検索）", role: "search" },
  { token: "GPTBot", label: "ChatGPT の学習用", role: "training" },
  { token: "ClaudeBot", label: "Claude の学習用", role: "training" },
  { token: "Google-Extended", label: "Gemini の学習用", role: "training" },
];

interface Rule {
  allow: boolean;
  path: string;
}
interface Group {
  agents: string[];
  rules: Rule[];
}

/** robots.txt を、ロボットの名前ごとのまとまりに分ける（RFC 9309 の読み方） */
export function parseRobots(text: string): { groups: Group[]; sitemaps: string[] } {
  const groups: Group[] = [];
  const sitemaps: string[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    if (key === "sitemap") {
      if (value) sitemaps.push(value);
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (key === "allow" || key === "disallow") {
      // 「Disallow:」（空）は何も止めない
      if (key === "disallow" && !value) continue;
      current.rules.push({ allow: key === "allow", path: value || "/" });
    }
  }
  return { groups, sitemaps };
}

function pathMatches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const re = new RegExp(`^${body.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}${anchored ? "$" : ""}`);
  return re.test(path);
}

/** そのロボットが、そのページ（ふつうはトップ "/"）を読んでよいか */
export function isAllowed(robots: { groups: Group[] }, token: string, path = "/"): boolean {
  const name = token.toLowerCase();
  let matched = robots.groups.filter((g) => g.agents.includes(name));
  if (!matched.length) matched = robots.groups.filter((g) => g.agents.includes("*"));
  const rules = matched.flatMap((g) => g.rules).filter((r) => pathMatches(r.path, path));
  if (!rules.length) return true;
  // いちばん長く一致した決まりが勝つ。同じ長さなら「読んでよい」が勝つ
  rules.sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
  return rules[0].allow;
}

/** ページの中の、ロボットへの印（meta robots・X-Robots-Tag）に、その言葉があるか */
function robotsDirective(html: string, header: string | null, word: RegExp): boolean {
  if (header && word.test(header)) return true;
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] ?? "";
    if (/name\s*=\s*["']?(robots|googlebot)["']?/i.test(tag) && word.test(content)) return true;
  }
  return false;
}

/** 「検索に出さないで」の印（noindex） */
export function hasNoindex(html: string, header: string | null): boolean {
  return robotsDirective(html, header, /\b(noindex|none)\b/i);
}

/** 「説明文を出さないで」の印（nosnippet）。Google はAIによる概要のリンク先にしない */
export function hasNosnippet(html: string, header: string | null): boolean {
  return robotsDirective(html, header, /\bnosnippet\b/i);
}

export interface AiReadableResult {
  /** 調べたトップページ（転送されたら転送先） */
  url: string;
  /** トップページが開けたか */
  pageOk: boolean;
  pageStatus: number | null;
  /** 「検索に出さないで」の印があるか */
  noindex: boolean;
  /** 「説明文を出さないで」の印があるか */
  nosnippet: boolean;
  /** robots.txt が読めたか。found=false は「置いていない」（＝止めていない） */
  robots: "found" | "none" | "error";
  bots: { token: string; label: string; role: AiBot["role"]; allowed: boolean }[];
  /** サイトの地図（sitemap.xml）があるか */
  sitemap: boolean;
  /** 会社の情報をAIに伝える印（構造化データ JSON-LD）がトップページにあるか */
  structuredData: boolean;
  isSample: boolean;
  checkedAt: string;
}

/** 結果を、社長に伝えるやることに直す。いちばん大事なものから */
export function readableAdvice(r: AiReadableResult): { tone: "ok" | "warn"; text: string }[] {
  const out: { tone: "ok" | "warn"; text: string }[] = [];
  if (!r.pageOk) {
    out.push({ tone: "warn", text: "トップページを開けませんでした。URLが合っているか確かめてください。サイトが止まっている場合は、ホームページを作った会社に相談してください。" });
    return out;
  }
  const blocked = r.bots.filter((b) => b.role === "search" && !b.allowed);
  if (r.robots === "error") out.push({ tone: "warn", text: "ロボットへの決まり（robots.txt）が読めませんでした。読めないと、AIがサイト全体を読まないことがあります。ホームページを作った会社に見てもらいましょう。" });
  if (blocked.length) out.push({ tone: "warn", text: `${blocked.map((b) => b.label).join("・")}に、ページを読むことを許可していない設定が見つかりました（直しても、読まれることや紹介されることの約束にはなりません）。ホームページを作った会社に、下の文を送ってください。` });
  if (r.noindex) out.push({ tone: "warn", text: "トップページに「検索に出さないで」という印（noindex）が付いています。作り途中の設定が残っているかもしれません。ホームページを作った会社に確かめてもらいましょう。" });
  if (r.nosnippet) out.push({ tone: "warn", text: "トップページに「説明文を出さないで」という印（nosnippet）が付いています。Google のAIによる概要で、リンク先に選ばれなくなります。ホームページを作った会社に確かめてもらいましょう。" });
  if (!out.length) out.push({ tone: "ok", text: "AIの検索用のロボットを止める設定は、見つかりませんでした。あとは記事で、会社の加工内容や対応できる条件を伝えていきましょう。" });
  if (!r.sitemap) out.push({ tone: "warn", text: "サイトの地図（sitemap.xml）が見つかりませんでした。あると、新しい記事を早く見つけてもらえます。WordPressなら最初から入っていることが多いので、作った会社に聞いてみてください。" });
  return out;
}

/** 制作会社へ送る文（止めているロボットがあるときだけ） */
export function requestToWebCompany(r: AiReadableResult): string | null {
  const blocked = r.bots.filter((b) => b.role === "search" && !b.allowed);
  if (!blocked.length && !r.noindex && !r.nosnippet && r.robots !== "error") return null;
  const lines = ["いつもお世話になっております。", `ホームページ（${r.url}）について、AIの検索に出られるよう設定を確かめていただけますか。`];
  if (blocked.length) lines.push(`・robots.txt で、次のロボットを止めないようにしてください：${blocked.map((b) => b.token).join("、")}`);
  if (r.robots === "error") lines.push("・robots.txt が開けない状態のようです。開けるようにしてください");
  if (r.noindex) lines.push("・トップページに meta robots の noindex が付いているようです。外してください");
  if (r.nosnippet) lines.push("・トップページに nosnippet が付いているようです。外してください");
  lines.push("学習用のロボット（GPTBot・ClaudeBot・Google-Extended）は、止めたままでもかまいません。", "よろしくお願いいたします。");
  return lines.join("\n");
}

/** URLの入力を、調べられる形に整える。だめなら null */
export function normalizeSiteUrl(input: string): string | null {
  let s = input.trim();
  if (!s) return null;
  if (s.startsWith("sc-domain:")) s = s.slice("sc-domain:".length);
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || u.username || u.password || u.port) return null;
    return `${u.protocol}//${u.hostname}/`;
  } catch {
    return null;
  }
}

/** 試作・未接続のときの見本 */
export function sampleReadable(url: string): AiReadableResult {
  return {
    url,
    pageOk: true,
    pageStatus: 200,
    noindex: false,
    nosnippet: false,
    robots: "found",
    bots: AI_BOTS.map((b) => ({ token: b.token, label: b.label, role: b.role, allowed: b.token !== "OAI-SearchBot" && b.token !== "GPTBot" })),
    sitemap: true,
    structuredData: false,
    isSample: true,
    checkedAt: new Date().toISOString(),
  };
}
