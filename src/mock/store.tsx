"use client";

// 画面試作用の擬似API。ブラウザ内に架空データを持ち、通信の遅れと失敗を再現する。
// 関数の形は docs/DATA.md「API案」と揃えてあり、API接続時（T2-9）にこの層だけを差し替える。

import { normalizePersonName } from "@/lib/personName";
import { normalizeOrgName } from "@/lib/orgName";
import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import type {
  AioCheck,
  AioMention,
  SearchConsoleLink,
  KnowledgeNote,
  ArticleImage,
  Answer,
  Article,
  ArticleVersion,
  Block,
  CoachingInternalNote,
  CoachingNote,
  CompanyProfile,
  FactCheck,
  FactCheckStatus,
  GenerationErrorCode,
  Organization,
  ReferenceArticle,
  Review,
  ReviewDecision,
  ReviewPolicy,
  SessionUser,
  Theme,
} from "@/types/domain";
import { slotOf } from "@/lib/imageSlot";
import type { ImageStyle } from "@/lib/ai/images";
import { applyAction, type ArticleAction, TransitionError } from "@/lib/workflow";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { RemoteBackend } from "@/lib/remote/backend";
import * as seed from "./data";
import { buildBody, buildOutline, buildTitleCandidates, extractFactChecks } from "./sampleGenerator";
import { sampleApplyAnswers, sampleAioCheck } from "@/lib/aioCheck";
import { sampleQuestionExamples } from "@/lib/growth/questionExamples";
import { splitByHeadings } from "@/lib/growth/aiImport";
import { mentionQuestions } from "@/lib/growth/mentionQuestions";
import { SAMPLE_SC_EMAIL, sampleSnapshot } from "@/lib/growth/searchConsoleSample";
import { type AiReadableResult, normalizeSiteUrl, sampleReadable } from "@/lib/growth/aiReadable";
import { localHearing } from "@/lib/growth/localKnowledge";
import { pickKnowledge } from "@/lib/growth/knowledge";
import { companyKnowledge } from "@/lib/growth/localKnowledge";
import type { HearingAnswer } from "@/prototype/growth";
import { isDay } from "@/lib/writingDay";

export interface MockDb {
  organizations: Organization[];
  coachingNotes: CoachingNote[];
  internalNotes: CoachingInternalNote[];
  themes: Theme[];
  referenceArticles: ReferenceArticle[];
  articles: Article[];
  versions: ArticleVersion[];
  factChecks: FactCheck[];
  reviews: Review[];
  /** AIOのチェック（人の確認の代わり） */
  aioChecks: AioCheck[];
  /** 会社のこと（ヒアリング）の答え。本物のデータでだけ読み込む。試作ではブラウザの中のヒアリングを使う */
  hearing?: Record<string, HearingAnswer>;
  /** ChatGPT などから取り込んだ会社の知識 */
  knowledgeNotes?: KnowledgeNote[];
  /** AIに紹介されたかのチェックの結果 */
  aioMentions?: AioMention[];
  /** Search Console とのつながりと、最後に読んだ数字 */
  searchConsole?: SearchConsoleLink[];
  /** ログインしている人が、しおり通信のメールを受け取らないと決めているか */
  newsletterOptOut?: boolean;
  /** ログインしている人が決めた「次に書く日」（日本時間 YYYY-MM-DD）。その日の朝にメールで知らせる */
  nextWritingDay?: string | null;
  draftAnswers: Record<string, { answers: Answer[]; step: number }>;
}

/** 試作パネルで切り替える「次の操作で起こすこと」 */
export interface Simulation {
  saveError: boolean;
  generationError: boolean;
  conflict: boolean;
  sessionExpired: boolean;
  slow: boolean;
}

export class ApiError extends Error {
  constructor(
    public readonly code: "save_failed" | "conflict" | "session_expired" | "forbidden" | "not_found" | GenerationErrorCode | TransitionError["code"],
    message: string,
  ) {
    super(message);
  }
}

const STORAGE_KEY = "cotam-blog-mock-v1";
const SESSION_KEY = "cotam-blog-mock-user";

function seedDb(): MockDb {
  return structuredClone({
    organizations: seed.ORGANIZATIONS,
    coachingNotes: seed.COACHING_NOTES,
    internalNotes: seed.INTERNAL_NOTES,
    themes: seed.THEMES,
    referenceArticles: seed.REFERENCE_ARTICLES,
    articles: seed.ARTICLES,
    versions: seed.VERSIONS,
    factChecks: seed.FACT_CHECKS,
    reviews: seed.REVIEWS,
    aioChecks: [],
    draftAnswers: seed.DRAFT_ANSWERS,
  });
}

function readStorage<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 保存できない環境（プライベートウィンドウ等）でも画面は動かす
  }
}

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const now = () => new Date().toISOString();

interface StoreValue {
  /** mock＝ブラウザ内の架空データ、remote＝Supabase の本物のデータ */
  mode: "mock" | "remote";
  ready: boolean;
  db: MockDb;
  user: SessionUser | null;
  sim: Simulation;
  /** 今月（YYYY-MM）。架空データでは固定、本物のデータでは日本時間の今月 */
  month: string;
  /** 本物のデータを読めなかった・所属が無いときの表示 */
  loadError: string | null;
  setSim: (s: Partial<Simulation>) => void;
  login: (userId: string) => void;
  logout: () => void;
  resetDemo: () => void;
  api: MockApi;
}

export type MockApi = ReturnType<typeof createApi>;

const StoreContext = createContext<StoreValue | null>(null);

/** 画面試作で作った画像（ブラウザの中だけ。再読み込みで消える） */
const mockImages = new Map<string, ArticleImage[]>();
const SAMPLE_IMAGE_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#e5e7eb"/><text x="320" y="190" font-size="28" text-anchor="middle" fill="#6b7280" font-family="sans-serif">サンプル（AIは未接続）</text></svg>',
)}`;

function createApi(
  getDb: () => MockDb,
  commit: (db: MockDb) => void,
  getUser: () => SessionUser | null,
  getSim: () => Simulation,
  clearSim: (k: keyof Simulation) => void,
  setUser: (user: SessionUser) => void = () => undefined,
) {
  const delay = (ms: number) => new Promise((r) => setTimeout(r, getSim().slow ? ms * 4 : ms));

  function requireUser(): SessionUser {
    const user = getUser();
    if (!user) throw new ApiError("session_expired", "ログインしてください");
    if (getSim().sessionExpired) {
      clearSim("sessionExpired");
      throw new ApiError("session_expired", "ログインの有効期限が切れました");
    }
    return user;
  }

  // 会社単位のアクセス制御。本番ではRLSとサーバー処理の両方で行う
  function requireOrg(user: SessionUser, orgId: string) {
    if (!user.organizationIds.includes(orgId)) throw new ApiError("forbidden", "この会社の情報を表示する権限がありません");
  }

  function getArticleForUser(db: MockDb, user: SessionUser, articleId: string): Article {
    const a = db.articles.find((x) => x.id === articleId);
    if (!a) throw new ApiError("not_found", "記事が見つかりません");
    requireOrg(user, a.organizationId);
    return a;
  }

  function policyOf(db: MockDb, orgId: string): ReviewPolicy {
    return db.organizations.find((o) => o.id === orgId)?.reviewPolicy ?? "optional";
  }

  function transition(db: MockDb, user: SessionUser, article: Article, action: ArticleAction): Article {
    try {
      return { ...applyAction(article, action, user.role, policyOf(db, article.organizationId)), updatedAt: now() };
    } catch (e) {
      if (e instanceof TransitionError) throw new ApiError(e.code, e.message);
      throw e;
    }
  }

  function replaceArticle(db: MockDb, a: Article): MockDb {
    return { ...db, articles: db.articles.map((x) => (x.id === a.id ? a : x)) };
  }

  function checkSaveSimulations(expectedLock?: number, actualLock?: number) {
    const sim = getSim();
    if (sim.saveError) {
      clearSim("saveError");
      throw new ApiError("save_failed", "保存できませんでした。通信状態を確認して、もう一度お試しください");
    }
    if (sim.conflict || (expectedLock !== undefined && expectedLock !== actualLock)) {
      clearSim("conflict");
      throw new ApiError("conflict", "別の画面で、この記事が先に直されました");
    }
  }

  async function runGeneration(orgId: string) {
    const db = getDb();
    const org = db.organizations.find((o) => o.id === orgId)!;
    if (org.generationsUsedThisMonth >= org.monthlyGenerationLimit) {
      throw new ApiError("limit_reached", "今月、AIで文章を作れる回数を使い切りました。サポート窓口にご相談ください");
    }
    await delay(1600);
    if (getSim().generationError) {
      clearSim("generationError");
      throw new ApiError("provider_error", "文章を作れませんでした。入力内容は残っています");
    }
    const fresh = getDb();
    commit({
      ...fresh,
      organizations: fresh.organizations.map((o) =>
        o.id === orgId ? { ...o, generationsUsedThisMonth: o.generationsUsedThisMonth + 1 } : o,
      ),
    });
  }

  return {
    /** 記事を新規作成（テーマ選択時） */
    async createArticle(input: { themeId: string } | { customTheme: { title: string; readerProblem: string } }) {
      const user = requireUser();
      await delay(300);
      let db = getDb();
      const orgId = user.organizationIds[0];
      let themeId: string;
      if ("themeId" in input) {
        themeId = input.themeId;
      } else {
        const theme: Theme = {
          id: uid("th"),
          organizationId: orgId,
          targetMonth: seed.CURRENT_MONTH,
          title: input.customTheme.title,
          readerProblem: input.customTheme.readerProblem,
          message: "",
          sortOrder: 99,
          source: "client",
        };
        db = { ...db, themes: [...db.themes, theme] };
        themeId = theme.id;
      }
      const article: Article = {
        id: uid("a"),
        organizationId: orgId,
        themeId,
        status: "drafting",
        currentVersionId: null,
        approvedVersionId: null,
        reviewRequestedVersionId: null,
        publishedUrl: null,
        publishedAt: null,
        publishedWithoutApproval: false,
        lockVersion: 0,
        updatedAt: now(),
      };
      commit({ ...db, articles: [article, ...db.articles] });
      return article;
    },

    /** 質問の回答を下書き保存 */
    async saveAnswers(articleId: string, answers: Answer[], step: number) {
      const user = requireUser();
      getArticleForUser(getDb(), user, articleId);
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      commit({
        ...db,
        draftAnswers: { ...db.draftAnswers, [articleId]: { answers, step } },
        articles: db.articles.map((a) => (a.id === articleId ? { ...a, updatedAt: now() } : a)),
      });
    },

    /** 記事の画像の一覧。enabled が false なら生成のボタンを出さない。unitCostYen は1枚の費用の目安 */
    async listImages(articleId: string): Promise<{ enabled: boolean; unitCostYen: number; images: ArticleImage[] }> {
      const user = requireUser();
      getArticleForUser(getDb(), user, articleId);
      // サンプルは費用がかからない
      return { enabled: true, unitCostYen: 0, images: mockImages.get(articleId) ?? [] };
    },

    /** 画像を作る（サンプル）。slots が空なら、今の版の提案すべて */
    // look（作風とサイトの雰囲気）はサンプルでは使わない。本番と同じ形で受け取る
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async generateImages(articleId: string, slots: string[], look?: { style: ImageStyle; mood: string }): Promise<{ images: ArticleImage[]; failed: number }> {
      const user = requireUser();
      const db = getDb();
      const article = getArticleForUser(db, user, articleId);
      const ideas = db.versions.find((v) => v.id === article.currentVersionId)?.imageIdeas;
      const all = [...(ideas?.eyecatch ? [{ slot: "eyecatch", alt: ideas.eyecatch.alt }] : []), ...(ideas?.perHeading ?? []).map((i) => ({ slot: slotOf(i.heading), alt: i.alt }))];
      const targets = slots.length ? all.filter((x) => slots.includes(x.slot)) : all;
      if (!targets.length) throw new ApiError("invalid_input", "先に本文を作ってください（画像の案がまだありません）");
      await delay(1600);
      if (getSim().generationError) {
        clearSim("generationError");
        throw new ApiError("provider_error", "画像を作れませんでした。もう一度お試しください");
      }
      const made = targets.map((t) => ({ slot: t.slot, alt: t.alt, url: SAMPLE_IMAGE_URL, downloadUrl: SAMPLE_IMAGE_URL, isSample: true, createdAt: now() }));
      const keep = (mockImages.get(articleId) ?? []).filter((x) => !made.some((m) => m.slot === x.slot));
      mockImages.set(articleId, [...keep, ...made]);
      return { images: mockImages.get(articleId)!, failed: 0 };
    },

    /** 今の版の画像の提案だけを作り直す（サンプル）。新しい版は作らない */
    async generateImageIdeas(articleId: string): Promise<void> {
      const user = requireUser();
      const db = getDb();
      const article = getArticleForUser(db, user, articleId);
      const version = db.versions.find((v) => v.id === article.currentVersionId);
      const headings = (version?.body ?? []).flatMap((b) => (b.type === "heading" && b.level === 2 ? [b.text] : []));
      if (!version || !headings.length) throw new ApiError("invalid_input", "先に本文を作ってください");
      await delay(1200);
      if (getSim().generationError) {
        clearSim("generationError");
        throw new ApiError("provider_error", "画像の提案を作れませんでした。もう一度お試しください");
      }
      const latest = getDb();
      commit({ ...latest, versions: latest.versions.map((v) => (v.id === version.id ? { ...v, imageIdeas: sampleAiExtras(headings).imageIdeas } : v)) });
    },

    /** 見出し案を作る（サンプル）。新しい版を作る */
    async generateOutline(articleId: string) {
      const user = requireUser();
      const article = getArticleForUser(getDb(), user, articleId);
      await runGeneration(article.organizationId);
      const db = getDb();
      const theme = db.themes.find((t) => t.id === article.themeId)!;
      const answers = db.draftAnswers[articleId]?.answers ?? [];
      const prev = db.versions.filter((v) => v.articleId === articleId);
      const v: ArticleVersion = {
        id: uid("v"),
        articleId,
        versionNo: prev.length + 1,
        title: theme.title,
        titleCandidates: buildTitleCandidates(theme),
        outline: buildOutline(answers).map((s) => ({ heading: s.heading })),
        body: [],
        answers,
        frozen: false,
        createdAt: now(),
        createdBy: user.id,
        isSample: true,
      };
      const next = transition(db, user, article, { type: "edit", newVersionId: v.id });
      commit(replaceArticle({ ...db, versions: [...db.versions, v] }, next));
      return v;
    },

    /** 本文を作る／もう一度作る（サンプル）。元の版は残し、新しい版を作る */
    async generateBody(articleId: string, headings: string[]) {
      const user = requireUser();
      const article = getArticleForUser(getDb(), user, articleId);
      await runGeneration(article.organizationId);
      const db = getDb();
      const theme = db.themes.find((t) => t.id === article.themeId)!;
      const org = db.organizations.find((o) => o.id === article.organizationId)!;
      const base = db.versions.find((v) => v.id === article.currentVersionId);
      const answers = base?.answers ?? db.draftAnswers[articleId]?.answers ?? [];
      const body = buildBody(answers, headings, theme, org.profile);
      const id = uid("v");
      const v: ArticleVersion = {
        id,
        articleId,
        versionNo: db.versions.filter((x) => x.articleId === articleId).length + 1,
        title: base?.title ?? theme.title,
        titleCandidates: base?.titleCandidates ?? buildTitleCandidates(theme),
        outline: headings.map((heading) => ({ heading })),
        body,
        answers,
        frozen: false,
        createdAt: now(),
        createdBy: user.id,
        isSample: true,
        ...sampleAiExtras(headings),
        knowledgeUsed: pickKnowledge(companyKnowledge(db, articleId, articleId)).map((k) => k.label),
      };
      const next = transition(db, user, article, { type: "edit", newVersionId: id });
      commit(
        replaceArticle({ ...db, versions: [...db.versions, v], factChecks: [...db.factChecks, ...extractFactChecks(body, id)] }, next),
      );
      return v;
    },

    /** 編集内容を新しい版として保存。lockVersion で編集競合を検知する */
    async saveVersion(articleId: string, input: { title: string; body: Block[]; outline?: { heading: string }[] }, expectedLock: number) {
      const user = requireUser();
      const article = getArticleForUser(getDb(), user, articleId);
      await delay(500);
      checkSaveSimulations(expectedLock, article.lockVersion);
      const db = getDb();
      const base = db.versions.find((v) => v.id === article.currentVersionId);
      const id = uid("v");
      const v: ArticleVersion = {
        id,
        articleId,
        versionNo: db.versions.filter((x) => x.articleId === articleId).length + 1,
        title: input.title,
        titleCandidates: base?.titleCandidates ?? [input.title],
        outline: input.outline ?? base?.outline ?? [],
        body: input.body,
        answers: base?.answers ?? [],
        frozen: false,
        createdAt: now(),
        createdBy: user.id,
        isSample: base?.isSample ?? false,
        imageIdeas: base?.imageIdeas,
        aiReview: base?.aiReview,
        knowledgeUsed: base?.knowledgeUsed,
      };
      // 要確認箇所の確認結果は、同じ箇所が残っていれば引き継ぐ
      const prevChecks = db.factChecks.filter((f) => f.versionId === base?.id);
      const checks = extractFactChecks(input.body, id).map((c) => {
        const same = prevChecks.find((p) => p.excerpt === c.excerpt);
        return same ? { ...c, status: same.status } : c;
      });
      const next = transition(db, user, article, { type: "edit", newVersionId: id });
      commit(replaceArticle({ ...db, versions: [...db.versions, v], factChecks: [...db.factChecks, ...checks] }, next));
      return { article: next, version: v };
    },

    /** 以前の版を復元（その内容で新しい版を作る） */
    async restoreVersion(articleId: string, versionId: string, expectedLock: number) {
      const db = getDb();
      const v = db.versions.find((x) => x.id === versionId && x.articleId === articleId);
      if (!v) throw new ApiError("not_found", "前の内容が見つかりません");
      return this.saveVersion(articleId, { title: v.title, body: v.body, outline: v.outline }, expectedLock);
    },

    async setFactCheck(factCheckId: string, status: FactCheckStatus) {
      requireUser();
      await delay(200);
      const db = getDb();
      commit({ ...db, factChecks: db.factChecks.map((f) => (f.id === factCheckId ? { ...f, status } : f)) });
    },

    /** まとめて確かめる（1つずつ25回押させない。2026-12-13） */
    async setFactChecks(factCheckIds: string[], status: FactCheckStatus) {
      requireUser();
      await delay(200);
      const db = getDb();
      const ids = new Set(factCheckIds);
      commit({ ...db, factChecks: db.factChecks.map((f) => (ids.has(f.id) ? { ...f, status } : f)) });
    },

    async requestReview(articleId: string) {
      const user = requireUser();
      const db0 = getDb();
      const article = getArticleForUser(db0, user, articleId);
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      const next = transition(db, user, article, { type: "request_review" });
      commit(
        replaceArticle({ ...db, versions: db.versions.map((v) => (v.id === next.reviewRequestedVersionId ? { ...v, frozen: true } : v)) }, next),
      );
    },

    async review(articleId: string, decision: ReviewDecision, comment: string) {
      const user = requireUser();
      const article = getArticleForUser(getDb(), user, articleId);
      await delay(400);
      checkSaveSimulations();
      let db = getDb();
      const versionId = article.reviewRequestedVersionId ?? article.currentVersionId ?? "";
      if (decision !== "comment") {
        const next = transition(db, user, article, { type: decision === "approved" ? "approve" : "request_changes" });
        db = replaceArticle(db, next);
      } else if (user.role !== "coach") {
        throw new ApiError("forbidden", "コメントはコタム担当者が行います");
      }
      const r: Review = { id: uid("r"), articleId, versionId, reviewerName: user.name, comment, decision, createdAt: now() };
      commit({ ...db, reviews: [...db.reviews, r] });
    },

    /** AIOのチェックを実施（サンプル）。今の版を点検し、足りない所を聞き返す質問を作る */
    async runAioCheck(articleId: string) {
      const user = requireUser();
      const article = getArticleForUser(getDb(), user, articleId);
      if (user.role !== "client_member") throw new ApiError("forbidden", "AIOのチェックは会社の担当の方が行います");
      await runGeneration(article.organizationId);
      const db = getDb();
      const version = db.versions.find((v) => v.id === article.currentVersionId);
      if (!version || version.body.length === 0) throw new ApiError("invalid_state", "本文ができてからチェックできます");
      const org = db.organizations.find((o) => o.id === article.organizationId);
      const result = sampleAioCheck({ body: version.body, answers: version.answers, profile: org?.profile ?? null, facts: db.factChecks.filter((f) => f.versionId === version.id) });
      const check: AioCheck = {
        id: uid("ac"),
        articleId,
        organizationId: article.organizationId,
        versionId: version.id,
        status: result.questions.length ? "asking" : "done",
        ...result,
        answers: [],
        resultVersionId: null,
        isSample: true,
        createdAt: now(),
      };
      commit({ ...db, aioChecks: [...db.aioChecks, check] });
      return check;
    },

    /** 聞き返しへの答えを、答えるたびに保存する */
    async saveAioAnswers(checkId: string, answers: Answer[]) {
      const user = requireUser();
      const db0 = getDb();
      const check = db0.aioChecks.find((c) => c.id === checkId);
      if (!check) throw new ApiError("not_found", "チェックが見つかりません");
      requireOrg(user, check.organizationId);
      await delay(300);
      checkSaveSimulations();
      const db = getDb();
      commit({ ...db, aioChecks: db.aioChecks.map((c) => (c.id === checkId ? { ...c, answers } : c)) });
    },

    /** 答えを記事に反映（サンプル）。新しい版を作り、チェックを終わりにする */
    async applyAioCheck(checkId: string) {
      const user = requireUser();
      const check = getDb().aioChecks.find((c) => c.id === checkId);
      if (!check) throw new ApiError("not_found", "チェックが見つかりません");
      const article = getArticleForUser(getDb(), user, check.articleId);
      await runGeneration(article.organizationId);
      const db = getDb();
      const base = db.versions.find((v) => v.id === article.currentVersionId)!;
      const body = sampleApplyAnswers(base.body, check.questions, check.answers);
      const id = uid("v");
      const v: ArticleVersion = {
        ...base,
        id,
        versionNo: db.versions.filter((x) => x.articleId === article.id).length + 1,
        body,
        frozen: false,
        createdAt: now(),
        createdBy: user.id,
        isSample: true,
      };
      const next = transition(db, user, article, { type: "edit", newVersionId: id });
      const prevChecks = db.factChecks.filter((f) => f.versionId === base.id);
      const checks = extractFactChecks(body, id).map((c) => {
        const same = prevChecks.find((p) => p.excerpt === c.excerpt);
        return same ? { ...c, status: same.status } : c;
      });
      commit(
        replaceArticle(
          {
            ...db,
            versions: [...db.versions, v],
            factChecks: [...db.factChecks, ...checks],
            aioChecks: db.aioChecks.map((c) => (c.id === checkId ? { ...c, status: "done" as const, resultVersionId: id } : c)),
          },
          next,
        ),
      );
      return v;
    },

    async markPublished(articleId: string, url: string) {
      const user = requireUser();
      const article = getArticleForUser(getDb(), user, articleId);
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      commit(replaceArticle(db, transition(db, user, article, { type: "publish", url, at: now() })));
    },

    async updateOrganization(orgId: string, patch: Partial<Organization>) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "coach") throw new ApiError("forbidden", "設定を変更できるのはコタム担当者です");
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      commit({ ...db, organizations: db.organizations.map((o) => (o.id === orgId ? { ...o, ...patch } : o)) });
    },

    async addTheme(orgId: string, input: { title: string; readerProblem: string; message: string }) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "coach") throw new ApiError("forbidden", "テーマを登録できるのはコタム担当者です");
      await delay(300);
      checkSaveSimulations();
      const db = getDb();
      const t: Theme = {
        id: uid("th"),
        organizationId: orgId,
        targetMonth: seed.CURRENT_MONTH,
        ...input,
        sortOrder: db.themes.filter((x) => x.organizationId === orgId).length + 1,
        source: "coach",
      };
      commit({ ...db, themes: [...db.themes, t] });
    },

    /** コタムがプロフィールを登録・更新。顧客の確認は取り直す */
    async saveProfile(orgId: string, profile: CompanyProfile) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "coach") throw new ApiError("forbidden", "プロフィールを編集できるのはコタム担当者です");
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      // 記入例は新しい内容で作り直す
      const { questionExamples: _old, ...fresh } = profile;
      void _old;
      commit({ ...db, organizations: db.organizations.map((o) => (o.id === orgId ? { ...o, profile: fresh, profileApprovedAt: null } : o)) });
    },

    /** 顧客がプロフィールの内容を確認した。確認済みのものだけがAIに渡る */
    /** AIに紹介されたかを調べる（サンプル：検索はしない） */
    async runMentionCheck(orgId: string) {
      const user = requireUser();
      requireOrg(user, orgId);
      await runGeneration(orgId);
      const db = getDb();
      const hearing = localHearing();
      const qs = mentionQuestions(hearing);
      if (!qs.length) throw new ApiError("save_failed", "先に「会社のことを教える」で、売りたいものと地域に答えてください");
      const rows: AioMention[] = qs.map((q) => ({ id: uid("am"), organizationId: orgId, question: q, mentioned: false, excerpt: "サンプル（AIは未接続）：検索できるAIのキーが入ると、ここに答えが入ります。", sources: [], isSample: true, createdAt: now() }));
      commit({ ...db, aioMentions: [...(db.aioMentions ?? []), ...rows] });
    },

    /** AIがホームページを読めるかの点検（サンプル：サイトは開かない） */
    async checkAiReadable(orgId: string, siteUrl: string): Promise<AiReadableResult> {
      const user = requireUser();
      requireOrg(user, orgId);
      await delay(900);
      const url = normalizeSiteUrl(siteUrl);
      if (!url) throw new ApiError("save_failed", "ホームページのURLを確かめてください（例：https://www.example.co.jp）");
      return sampleReadable(url);
    },

    /** お客様が Search Console に足す、コタムのアドレス。準備がまだなら null */
    async searchConsoleAccount(): Promise<string | null> {
      await delay(200);
      return SAMPLE_SC_EMAIL;
    },

    /** Search Console をつなぐ（サンプル：URLの形だけ確かめて、それらしい数字を入れる） */
    async connectSearchConsole(orgId: string, siteUrl: string): Promise<{ connected: boolean; message?: string }> {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "client_member") throw new ApiError("forbidden", "つなげるのは会社の担当の方です");
      await delay(1200);
      const site = siteUrl.trim();
      if (!/^(sc-domain:)?(https?:\/\/)?[^\s/]+\.[^\s/]+/i.test(site)) throw new ApiError("save_failed", "サイトのURLを確かめてください（例：https://example.jp/）");
      const db = getDb();
      const services = (localHearing().services?.text ?? "").split(/[\n、,／/。]/).map((x) => x.trim()).filter((x) => x && x.length <= 16).slice(0, 2);
      const link: SearchConsoleLink = { organizationId: orgId, siteUrl: site, verifiedAt: now(), lastError: null, snapshot: sampleSnapshot(db.articles.filter((a) => a.organizationId === orgId && a.status === "published"), services), fetchedAt: now(), isSample: true };
      commit({ ...db, searchConsole: [...(db.searchConsole ?? []).filter((x) => x.organizationId !== orgId), link] });
      return { connected: true };
    },

    /** 古くなった数字を読み直す（サンプルでは何もしない） */
    async refreshSearchConsole(orgId: string) {
      requireOrg(requireUser(), orgId);
    },

    /** 社名を直す（マイページ）。記事やAIへの指示に使う社名もこれになる */
    async renameOrganization(orgId: string, name: string) {
      const user = requireUser();
      requireOrg(user, orgId);
      await delay(300);
      checkSaveSimulations();
      const clean = normalizeOrgName(name);
      if (!clean) throw new ApiError("save_failed", "社名は1〜60文字で入れてください（URLや記号の < > は使えません）");
      const db = getDb();
      commit({ ...db, organizations: db.organizations.map((o) => (o.id === orgId ? { ...o, name: clean } : o)) });
    },

    /** 自分の名前を直す（マイページ） */
    async renameSelf(name: string) {
      const user = requireUser();
      await delay(300);
      checkSaveSimulations();
      const clean = normalizePersonName(name);
      if (!clean) throw new ApiError("save_failed", "お名前は1〜30文字で入れてください");
      setUser({ ...user, name: clean });
    },

    /** ログインしているメールアドレス（試作では架空） */
    async accountEmail(): Promise<string | null> {
      requireUser();
      return "（試作）tantou@example.jp";
    },

    /** しおり通信のメールを受け取るか */
    async setNewsletterOptOut(optOut: boolean) {
      requireUser();
      await delay(200);
      commit({ ...getDb(), newsletterOptOut: optOut });
    },

    /** 次に書く日を決める（null で取り消す）。試作ではメールは送らない */
    async setNextWritingDay(orgId: string, day: string | null) {
      const user = requireUser();
      requireOrg(user, orgId);
      await delay(200);
      if (day !== null && !isDay(day)) throw new ApiError("save_failed", "日にちを選び直してください");
      commit({ ...getDb(), nextWritingDay: day });
    },

    /** しおり通信を自分あてに試しに送る（試作では送らず、送った形にだけする） */
    async sendTestNewsletter() {
      requireUser();
      await delay(800);
      return { to: "（試作なので、実際には送りません）" };
    },

    /** ChatGPT などのまとめを読み取って、会社の知識の候補にする（サンプル：【見出し】ごとに分けるだけ） */
    async readImport(orgId: string, text: string) {
      const user = requireUser();
      requireOrg(user, orgId);
      await delay(1200);
      if (!text.trim()) throw new ApiError("save_failed", "AIの返事を貼り付けてください");
      return splitByHeadings(text);
    },

    /** 選んだ知識を覚える */
    async saveKnowledgeNotes(orgId: string, items: { label: string; text: string }[]) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "client_member") throw new ApiError("forbidden", "取り込めるのは会社の担当の方です");
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      const notes: KnowledgeNote[] = items.map((x) => ({ id: uid("kn"), organizationId: orgId, source: "ai_import", label: x.label, text: x.text, createdAt: now() }));
      commit({ ...db, knowledgeNotes: [...(db.knowledgeNotes ?? []), ...notes] });
    },

    async deleteKnowledgeNote(noteId: string) {
      requireUser();
      await delay(200);
      const db = getDb();
      commit({ ...db, knowledgeNotes: (db.knowledgeNotes ?? []).filter((n) => n.id !== noteId) });
    },

    /** これまでのブログ記事を、過去記事として足す（次の記事づくりに使う） */
    async addBlogArticle(orgId: string, input: { title: string; body: string; url: string | null }) {
      const user = requireUser();
      requireOrg(user, orgId);
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      const r: ReferenceArticle = { id: uid("ref"), organizationId: orgId, title: input.title, body: input.body, url: input.url, publishedOn: null, usableForAi: true };
      commit({ ...db, referenceArticles: [...db.referenceArticles, r] });
    },

    /** 記事の質問の記入例を、会社に合わせて作る（サンプル） */
    async ensureQuestionExamples(orgId: string) {
      requireUser();
      const org = getDb().organizations.find((o) => o.id === orgId);
      if (!org?.profile || org.profile.questionExamples) return;
      await delay(600);
      const db = getDb();
      const examples = sampleQuestionExamples(org.profile);
      commit({ ...db, organizations: db.organizations.map((o) => (o.id === orgId && o.profile ? { ...o, profile: { ...o.profile, questionExamples: examples } } : o)) });
    },

    /** ヒアリングの答えから会社の情報をまとめる（サンプル）。試作のヒアリングはブラウザの中にある */
    async buildProfileFromHearing(orgId: string) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "client_member") throw new ApiError("forbidden", "会社の情報を作れるのは、会社の担当の方です");
      await delay(1200);
      const grow = readStorage<{ answers?: Record<string, { text?: string }> }>("cotam-grow-prototype-v1");
      const t = (id: string) => grow?.answers?.[id]?.text?.trim() ?? "";
      if (!t("business") || !t("customers")) throw new ApiError("save_failed", "先に「会社のことを教える」で、お仕事とお客様について答えてください");
      const profile: CompanyProfile = {
        business: [t("business"), t("area") && `地域：${t("area")}`].filter(Boolean).join("　"),
        targetCustomers: t("customers"),
        strengths: t("strengths"),
        tone: "ですます調。専門用語には短い説明を添える",
        bannedExpressions: t("avoid") || "根拠を示せない言い切り（業界最安・絶対に など）",
        contact: "",
      };
      const db = getDb();
      commit({ ...db, organizations: db.organizations.map((o) => (o.id === orgId ? { ...o, profile, profileApprovedAt: null } : o)) });
    },

    async approveProfile(orgId: string) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "client_member") throw new ApiError("forbidden", "会社の情報の確認は、会社の担当の方が行います");
      await delay(300);
      checkSaveSimulations();
      const db = getDb();
      commit({ ...db, organizations: db.organizations.map((o) => (o.id === orgId ? { ...o, profileApprovedAt: now() } : o)) });
    },

    async saveCoachingNote(orgId: string, input: Omit<CoachingNote, "id" | "organizationId" | "targetMonth">, internalNote: string) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "coach") throw new ApiError("forbidden", "指導メモを編集できるのはコタム担当者です");
      await delay(400);
      checkSaveSimulations();
      const db = getDb();
      const month = seed.CURRENT_MONTH;
      const existing = db.coachingNotes.find((n) => n.organizationId === orgId && n.targetMonth === month);
      const note: CoachingNote = { id: existing?.id ?? uid("cn"), organizationId: orgId, targetMonth: month, ...input };
      commit({
        ...db,
        coachingNotes: [...db.coachingNotes.filter((n) => n !== existing), note],
        internalNotes: [
          ...db.internalNotes.filter((n) => !(n.organizationId === orgId && n.targetMonth === month)),
          { organizationId: orgId, targetMonth: month, note: internalNote },
        ],
      });
    },

    async addReferenceArticle(orgId: string, input: Omit<ReferenceArticle, "id" | "organizationId">) {
      const user = requireUser();
      requireOrg(user, orgId);
      if (user.role !== "coach") throw new ApiError("forbidden", "過去記事を登録できるのはコタム担当者です");
      await delay(300);
      checkSaveSimulations();
      const db = getDb();
      commit({ ...db, referenceArticles: [...db.referenceArticles, { id: uid("ref"), organizationId: orgId, ...input }] });
    },

    async setReferenceUsable(refId: string, usableForAi: boolean) {
      const user = requireUser();
      const db = getDb();
      const ref = db.referenceArticles.find((r) => r.id === refId);
      if (!ref) throw new ApiError("not_found", "過去記事が見つかりません");
      requireOrg(user, ref.organizationId);
      if (user.role !== "coach") throw new ApiError("forbidden", "設定を変更できるのはコタム担当者です");
      await delay(200);
      commit({ ...db, referenceArticles: db.referenceArticles.map((r) => (r.id === refId ? { ...r, usableForAi } : r)) });
    },
  };
}

/** 試作用の招待トークン。本番ではハッシュで保存し、期限と使用済みを検査する */
export const DEMO_INVITES: Record<string, { userId: string; expired: boolean }> = {
  "demo-hanamaru": { userId: "u_hanamaru", expired: false },
  "demo-expired": { userId: "u_hanamaru", expired: true },
};

const DEFAULT_SIM: Simulation = { saveError: false, generationError: false, conflict: false, sessionExpired: false, slow: false };

interface BackendState {
  ready: boolean;
  db: MockDb;
  user: SessionUser | null;
  sim: Simulation;
}

function withDefaults(db: MockDb | null): MockDb | null {
  return db ? { ...db, aioChecks: db.aioChecks ?? [] } : null;
}

/** ブラウザ内の擬似バックエンド。React の外に状態を持ち、useSyncExternalStore で読む */
class MockBackend {
  private state: BackendState | null = null;
  private listeners = new Set<() => void>();
  readonly serverState: BackendState = { ready: false, db: seedDb(), user: null, sim: DEFAULT_SIM };

  get = (): BackendState => {
    if (!this.state) {
      const userId = readStorage<string>(SESSION_KEY);
      this.state = {
        ready: true,
        // AIOのチェックを足す前に保存した架空データにも、空の一覧を足して読む
        db: withDefaults(readStorage<MockDb>(STORAGE_KEY)) ?? seedDb(),
        user: seed.USERS.find((x) => x.id === userId) ?? null,
        sim: DEFAULT_SIM,
      };
    }
    return this.state;
  };

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  set(patch: Partial<BackendState>) {
    this.state = { ...this.get(), ...patch };
    if (patch.db) writeStorage(STORAGE_KEY, patch.db);
    if ("user" in patch) writeStorage(SESSION_KEY, patch.user?.id ?? null);
    this.listeners.forEach((l) => l());
  }
}

const backend = new MockBackend();
const api = createApi(
  () => backend.get().db,
  (db) => backend.set({ db }),
  () => backend.get().user,
  () => backend.get().sim,
  (k) => backend.set({ sim: { ...backend.get().sim, [k]: false } }),
  (user) => backend.set({ user }),
);

const actions = {
  setSim: (s: Partial<Simulation>) => backend.set({ sim: { ...backend.get().sim, ...s } }),
  login: (userId: string) => backend.set({ user: seed.USERS.find((x) => x.id === userId) ?? null }),
  logout: () => backend.set({ user: null }),
  resetDemo: () => backend.set({ db: seedDb() }),
};

// Supabase の接続先があれば本物のデータ、無ければ架空データで動かす
let remote: RemoteBackend | null = null;
function getRemote(): RemoteBackend | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  remote ??= new RemoteBackend(env);
  return remote;
}

function MockStoreProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(backend.subscribe, backend.get, () => backend.serverState);
  const value = useMemo<StoreValue>(
    () => ({ ...state, ...actions, api, mode: "mock", month: seed.CURRENT_MONTH, loadError: null }),
    [state],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function RemoteStoreProvider({ remote, children }: { remote: RemoteBackend; children: React.ReactNode }) {
  const state = useSyncExternalStore(remote.subscribe, remote.get, () => remote.serverState);
  const value = useMemo<StoreValue>(() => ({ ...state, ...remote.actions, api: remote.api, mode: "remote" }), [state, remote]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const r = getRemote();
  return r ? <RemoteStoreProvider remote={r}>{children}</RemoteStoreProvider> : <MockStoreProvider>{children}</MockStoreProvider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error("StoreProvider の内側で使ってください");
  return v;
}

/** 画像の提案と点検のサンプル。本物のAIと見間違えないよう、すべてに「サンプル（AIは未接続）」を付ける */
function sampleAiExtras(headings: string[]): Pick<ArticleVersion, "imageIdeas" | "aiReview"> {
  const label = "サンプル（AIは未接続）";
  const idea = (heading: string) => ({ heading, photoIdea: `${label}：「${heading || "記事全体"}」に合う写真の提案が入ります。`, alt: heading || "アイキャッチ", imagePrompt: "A simple illustration" });
  return {
    imageIdeas: { eyecatch: idea(""), perHeading: headings.map(idea) },
    aiReview: {
      provider: "sample",
      summary: `${label}：独自性・AI検索への対策・AIらしさなどの点検結果が入ります。`,
      findings: [{ category: "ai_tone", excerpt: headings[0] ?? "", advice: `${label}：指摘の例。本物のAIでは、指摘に沿って書き直した本文になります。` }],
      rewritten: false,
    },
  };
}
