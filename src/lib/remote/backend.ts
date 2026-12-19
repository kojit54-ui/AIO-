"use client";

// 本物のデータ（Supabase）を使う画面側の層。src/mock/store.tsx の架空データと同じ形（MockDb と api）で画面に渡す。
// 読み書きはログイン中の利用者として行い、会社ごとの制限・状態遷移・版の固定はDB（RLSとトリガー）が検査する。
// 生成だけはAIのキーを持つサーバー（/api/articles/[id]/generations）を通す。
// 件数が少ない前提（3〜5社）で、変更のたびに見える範囲をまとめて読み直す。

import type { AiReadableResult } from "@/lib/growth/aiReadable";
import { normalizePersonName } from "@/lib/personName";
import { CONFIRM_PATH } from "@/lib/billing/plan";
import { createBrowserClient } from "@supabase/ssr";
import { answerFromDb, type HearingAnswerRow } from "@/prototype/remote";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Answer, Article, ArticleImage, ArticleVersion, Block, CompanyProfile, FactCheckStatus, GenerationErrorCode, ReviewDecision, ScSnapshot, SessionUser } from "@/types/domain";
import { applyAction, type ArticleAction, TransitionError } from "@/lib/workflow";
import { extractFactChecks } from "@/mock/sampleGenerator";
import type { MockApi, MockDb, Simulation } from "@/mock/store";
import { ApiError } from "@/mock/store";
import type { SupabaseEnv } from "@/lib/supabase/env";
import {
  countBodyRunsThisMonth,
  currentMonthJst,
  fromArticle,
  fromMonth,
  toArticle,
  toCoachingNote,
  toFactCheck,
  toInternalNote,
  toOrganization,
  toReferenceArticle,
  toReview,
  toTheme,
  toVersion,
  carriedSettings,
  toAioCheck,
} from "./mapping";

export interface RemoteState {
  ready: boolean;
  db: MockDb;
  user: SessionUser | null;
  sim: Simulation;
  month: string;
  /** 読み込みに失敗したときの表示用 */
  loadError: string | null;
}

const EMPTY_DB: MockDb = {
  organizations: [],
  coachingNotes: [],
  internalNotes: [],
  themes: [],
  referenceArticles: [],
  articles: [],
  versions: [],
  factChecks: [],
  reviews: [],
  aioChecks: [],
  draftAnswers: {},
};
const NO_SIM: Simulation = { saveError: false, generationError: false, conflict: false, sessionExpired: false, slow: false };

const GENERATION_MESSAGES: Record<GenerationErrorCode, string> = {
  limit_reached: "今月、AIで文章を作れる回数を使い切りました。サポート窓口にご相談ください",
  busy: "同じ会社で文章を作っている途中です。終わってからもう一度お試しください",
  budget_exceeded: "今月は新しい文章を作れなくなっています。サポート窓口にご連絡ください",
  timeout: "時間内に文章を作れませんでした。入力内容は残っています",
  provider_error: "文章を作れませんでした。入力内容は残っています",
  invalid_input: "入力の内容を確認してください",
};

/** supabase-js のエラーを画面のエラーに変える。本文や個人情報はログに出さない */
function toApiError(error: { code?: string; message?: string } | null, fallback = "保存できませんでした。通信状態を確認して、もう一度お試しください"): ApiError {
  if (error?.code === "40001" || error?.code === "23505") return new ApiError("conflict", "別の画面で、この記事が先に直されました");
  if (error?.code === "42501" || error?.code === "PGRST301") return new ApiError("forbidden", "この操作はできません");
  if (error?.code === "PGRST303" || error?.message?.includes("JWT")) return new ApiError("session_expired", "ログインの有効期限が切れました");
  return new ApiError("save_failed", fallback);
}

export class RemoteBackend {
  private state: RemoteState;
  private listeners = new Set<() => void>();
  private _client: SupabaseClient | null = null;
  readonly serverState: RemoteState;

  /** ブラウザでだけ作る（サーバーでの描画中は使わない） */
  private get client(): SupabaseClient {
    this._client ??= createBrowserClient(this.env.url, this.env.anonKey);
    return this._client;
  }

  constructor(private readonly env: SupabaseEnv) {
    const initial = { ready: false, db: EMPTY_DB, user: null, sim: NO_SIM, month: currentMonthJst(), loadError: null };
    this.state = initial;
    this.serverState = initial;
    if (typeof window !== "undefined") void this.load();
  }

  get = (): RemoteState => this.state;

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private set(patch: Partial<RemoteState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  /** ログイン中の利用者と、見える範囲のデータをまとめて読む */
  async load(): Promise<void> {
    const c = this.client;
    const { data: auth } = await c.auth.getUser();
    if (!auth.user) {
      this.set({ ready: true, user: null, db: EMPTY_DB, loadError: null });
      return;
    }
    const uid = auth.user.id;
    const [members, admin, orgs, notes, internal, themes, refs, articles, versions, facts, reviews, aioChecks, hearing, knowledgeNotes, aioMentions, searchConsole, optouts, runs, plan] = await Promise.all([
      c.from("memberships").select("organization_id, role").eq("user_id", uid).is("revoked_at", null),
      c.from("app_admins").select("user_id").eq("user_id", uid).maybeSingle(),
      c.from("organizations").select("*").order("name"),
      c.from("coaching_notes").select("*"),
      c.from("coaching_internal_notes").select("*"),
      c.from("themes").select("*").order("sort_order"),
      c.from("reference_articles").select("*").order("created_at"),
      c.from("articles").select("*").order("updated_at", { ascending: false }),
      c.from("article_versions").select("*").order("version_no"),
      c.from("fact_checks").select("*"),
      c.from("reviews").select("*").order("created_at"),
      c.from("aio_checks").select("*").order("created_at"),
      c.from("hearing_answers").select("*"),
      c.from("knowledge_notes").select("*").order("created_at", { ascending: false }),
      c.from("aio_mentions").select("*").order("created_at", { ascending: false }).limit(60),
      c.from("search_console").select("*"),
      c.from("newsletter_optouts").select("user_id").eq("user_id", uid),
      c.from("generation_runs").select("organization_id, kind, status, created_at").gte("created_at", new Date(Date.now() - 32 * 864e5).toISOString()),
      c.from("writing_plans").select("planned_on").eq("user_id", uid).maybeSingle(),
    ]);
    const failed = [members, orgs, notes, themes, refs, articles, versions, facts, reviews, runs].find((r) => r.error);
    if (failed) {
      this.set({ ready: true, loadError: "データを読み込めませんでした。再読み込みしてください" });
      return;
    }

    const month = currentMonthJst();
    const isAdmin = !!admin.data;
    const roles = members.data ?? [];
    const coachOrgs = roles.filter((m) => m.role === "coach").map((m) => m.organization_id as string);
    const clientOrgs = roles.filter((m) => m.role === "client_member").map((m) => m.organization_id as string);
    // 全社管理者はすべての会社をコタム担当者として扱う（DBの is_coach と同じ）
    const role = isAdmin || coachOrgs.length > 0 ? "coach" : "client_member";
    const organizationIds = isAdmin ? (orgs.data ?? []).map((o) => o.id as string) : role === "coach" ? coachOrgs : clientOrgs;
    const user: SessionUser | null =
      organizationIds.length > 0 ? { id: uid, name: (auth.user.user_metadata?.name as string) || auth.user.email || "利用者", role, organizationIds } : null;

    // 申し込みの途中（会社を作る前・カード登録の前）の人は、最終確認の画面へ戻す
    if (!user && !isAdmin && auth.user.user_metadata?.signup_org_name) {
      window.location.replace(CONFIRM_PATH);
      return;
    }
    const runRows = runs.data ?? [];
    const articleRows = articles.data ?? [];
    this.set({
      ready: true,
      loadError: user
        ? null
        : isAdmin
          ? "会社がまだありません。招待と所属の管理（/admin/invitations）から会社を追加してください"
          : "この会社の情報を表示する権限がありません。担当者にお問い合わせください",
      month,
      user,
      db: {
        organizations: (orgs.data ?? []).map((o) => toOrganization(o, countBodyRunsThisMonth(runRows, o.id, month))),
        coachingNotes: (notes.data ?? []).map(toCoachingNote),
        internalNotes: (internal.data ?? []).map(toInternalNote),
        themes: (themes.data ?? []).map(toTheme),
        referenceArticles: (refs.data ?? []).map(toReferenceArticle),
        articles: articleRows.map(toArticle),
        versions: (versions.data ?? []).map(toVersion),
        factChecks: (facts.data ?? []).map(toFactCheck),
        reviews: (reviews.data ?? []).map(toReview),
        // 表を足す SQL（20261102120000_aio_check.sql）をまだ流していない環境でも、ほかの画面は動かす
        aioChecks: aioChecks.error ? [] : (aioChecks.data ?? []).map(toAioCheck),
        newsletterOptOut: !optouts.error && (optouts.data ?? []).length > 0,
        // 表を足す SQL（20261107090000_writing_plans.sql）をまだ流していない環境では、決めていない扱い
        nextWritingDay: plan.error ? null : ((plan.data?.planned_on as string | undefined) ?? null),
        aioMentions: aioMentions.error
          ? []
          : (aioMentions.data ?? []).map((r) => ({
              id: r.id as string,
              organizationId: r.organization_id as string,
              question: r.question as string,
              mentioned: !!r.mentioned,
              excerpt: (r.excerpt as string) ?? "",
              sources: Array.isArray(r.sources) ? (r.sources as { url: string; title: string }[]) : [],
              isSample: !!r.is_sample,
              createdAt: r.created_at as string,
            })),
        // 表を足す SQL（20261102160000_search_console.sql）をまだ流していない環境では、つながっていない扱い
        searchConsole: searchConsole.error
          ? []
          : (searchConsole.data ?? []).map((r) => ({
              organizationId: r.organization_id as string,
              siteUrl: r.site_url as string,
              verifiedAt: (r.verified_at as string | null) ?? null,
              lastError: (r.last_error as string | null) ?? null,
              snapshot: (r.snapshot as ScSnapshot | null) ?? null,
              fetchedAt: (r.fetched_at as string | null) ?? null,
              isSample: false,
            })),
        knowledgeNotes: knowledgeNotes.error
          ? []
          : (knowledgeNotes.data ?? []).map((r) => ({ id: r.id as string, organizationId: r.organization_id as string, source: r.source as "ai_import" | "manual", label: r.label as string, text: r.text as string, createdAt: r.created_at as string })),
        // 会社のこと（ヒアリング）。担当の会社が複数あるコタムでは混ざるので、お客様（1社）のときだけ使う
        hearing: hearing.error || role !== "client_member" ? {} : Object.fromEntries((hearing.data ?? []).map((r) => [r.question_id as string, answerFromDb(r as HearingAnswerRow)])),
        draftAnswers: Object.fromEntries(
          articleRows.map((a) => [a.id as string, { answers: (a.draft_answers as Answer[]) ?? [], step: (a.draft_step as number) ?? 0 }]),
        ),
      },
    });
  }

  private requireUser(): SessionUser {
    const u = this.state.user;
    if (!u) throw new ApiError("session_expired", "ログインしてください");
    return u;
  }

  private article(id: string): Article {
    const a = this.state.db.articles.find((x) => x.id === id);
    if (!a) throw new ApiError("not_found", "記事が見つかりません");
    return a;
  }

  private transition(article: Article, action: ArticleAction): Article {
    const user = this.requireUser();
    const policy = this.state.db.organizations.find((o) => o.id === article.organizationId)?.reviewPolicy ?? "optional";
    try {
      return applyAction(article, action, user.role, policy);
    } catch (e) {
      if (e instanceof TransitionError) throw new ApiError(e.code, e.message);
      throw e;
    }
  }

  /** 記事を更新する。読んだ時点の lock_version と一致するときだけ書き、ずれていれば競合にする */
  private async writeArticle(before: Article, next: Article, extra: Record<string, unknown> = {}) {
    const { data, error } = await this.client
      .from("articles")
      .update({ ...fromArticle(next), ...extra })
      .eq("id", before.id)
      .eq("lock_version", before.lockVersion)
      .select("id");
    if (error) throw await this.failed(error);
    if (!data?.length) throw await this.failed({ code: "40001" });
  }

  /** 記事の変更と版・要確認箇所・レビューの追加を1つのトランザクションで行う（DBの save_article_change） */
  private async saveChange(
    before: Article,
    next: Article | null,
    extra: { version?: Record<string, unknown>; factChecks?: Record<string, unknown>[]; review?: Record<string, unknown> } = {},
  ): Promise<string | null> {
    const { data, error } = await this.client.rpc("save_article_change", {
      p_article_id: before.id,
      p_expected_lock: before.lockVersion,
      p_article: next ? fromArticle(next) : null,
      p_version: extra.version ?? null,
      p_fact_checks: extra.factChecks ?? [],
      p_review: extra.review ?? null,
    });
    if (error) throw await this.failed(error);
    return data as string | null;
  }

  /** 競合したら最新の状態を読み直してから伝える（「自分の内容を新しい版として残す」が最新の lock_version を使えるように） */
  private async failed(error: { code?: string; message?: string }): Promise<ApiError> {
    const e = toApiError(error);
    if (e.code === "conflict") await this.load().catch(() => undefined);
    return e;
  }

  /** AIを使うサーバーの処理を呼び、終わったら読み直す。失敗はサーバーの文をそのまま出す */
  private async post<T>(url: string, body: Record<string, unknown>, fallback: string): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, idempotencyKey: crypto.randomUUID() }),
    }).catch(() => null);
    const json = ((await res?.json().catch(() => ({}))) ?? {}) as T & { code?: string; message?: string };
    await this.load();
    if (!res?.ok) throw new ApiError((json.code ?? "provider_error") as "provider_error", json.message ?? fallback);
    return json;
  }

  private async generate(articleId: string, body: Record<string, unknown>) {
    this.requireUser();
    const before = this.article(articleId).currentVersionId;
    let res: Response | null = null;
    try {
      res = await fetch(`/api/articles/${encodeURIComponent(articleId)}/generations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, idempotencyKey: crypto.randomUUID() }),
      });
    } catch {
      res = null;
    }
    const json = res ? ((await res.json().catch(() => ({}))) as { code?: string; message?: string; versionId?: string }) : {};
    await this.load();
    if (!res?.ok || !json.versionId) {
      // 本文づくりは長いと、保存までできたのに返事だけ届かないことがある（2026-11-08 本番の通しテスト）。
      // 返事が無い・中身が無いときは少し待って読み直し、新しい版ができていればそれを使う（同じ記事を2回作らせない）
      if (!res || !json.code) {
        const found = await this.waitForNewVersion(articleId, before);
        if (found) return found;
      }
      if (!res) throw new ApiError("provider_error", GENERATION_MESSAGES.provider_error);
      const code = (json.code ?? "provider_error") as GenerationErrorCode | "session_expired" | "forbidden" | "not_found";
      throw new ApiError(code, json.message ?? GENERATION_MESSAGES[code as GenerationErrorCode] ?? GENERATION_MESSAGES.provider_error);
    }
    const v = this.state.db.versions.find((x) => x.id === json.versionId);
    if (!v) throw new ApiError("not_found", "前の内容が見つかりません");
    return v;
  }

  /** 生成の返事が届かなかったとき、新しい版が保存されていないか読み直す。
   * サーバーは最大300秒（maxDuration）まで書き続けるので、通信が先に切れても5分までは待つ */
  private async waitForNewVersion(articleId: string, before: string | null): Promise<ArticleVersion | null> {
    for (let i = 0; i < 60; i++) {
      const now = this.state.db.articles.find((a) => a.id === articleId)?.currentVersionId ?? null;
      if (now && now !== before) return this.state.db.versions.find((x) => x.id === now) ?? null;
      await new Promise((r) => setTimeout(r, 5000));
      await this.load();
    }
    return null;
  }

  readonly api: MockApi = {
    createArticle: async (input) => {
      const user = this.requireUser();
      const orgId = user.organizationIds[0];
      let themeId: string;
      if ("themeId" in input) {
        themeId = input.themeId;
      } else {
        const { data, error } = await this.client
          .from("themes")
          .insert({
            organization_id: orgId,
            target_month: fromMonth(this.state.month),
            title: input.customTheme.title,
            reader_problem: input.customTheme.readerProblem,
            sort_order: 99,
            source: "client",
          })
          .select("id")
          .single();
        if (error) throw toApiError(error, "テーマを保存できませんでした");
        themeId = data.id;
      }
      const { data, error } = await this.client
        .from("articles")
        .insert({ organization_id: orgId, theme_id: themeId, created_by: user.id })
        .select("*")
        .single();
      if (error) throw toApiError(error, "記事を作れませんでした。もう一度お試しください");
      await this.load();
      return toArticle(data);
    },

    saveAnswers: async (articleId, answers, step) => {
      const a = this.article(articleId);
      await this.writeArticle(a, { ...a, lockVersion: a.lockVersion + 1 }, { draft_answers: answers, draft_step: step });
      await this.load();
    },

    generateOutline: (articleId) => this.generate(articleId, { kind: "outline" }),

    generateBody: (articleId, headings) => this.generate(articleId, { kind: "body", headings }),

    listImages: async (articleId) => {
      this.requireUser();
      const res = await fetch(`/api/articles/${encodeURIComponent(articleId)}/images`).catch(() => null);
      const json = (await res?.json().catch(() => ({}))) as { enabled?: boolean; unitCostYen?: number; images?: ArticleImage[]; code?: string; message?: string };
      if (!res?.ok) throw new ApiError((json.code ?? "save_failed") as "save_failed", json.message ?? "画像を読み込めませんでした");
      return { enabled: json.enabled === true, unitCostYen: json.unitCostYen ?? 0, images: json.images ?? [] };
    },

    generateImages: async (articleId, slots, look) => {
      this.requireUser();
      const res = await fetch(`/api/articles/${encodeURIComponent(articleId)}/images`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slots, idempotencyKey: crypto.randomUUID(), ...look }),
      }).catch(() => null);
      const json = (await res?.json().catch(() => ({}))) as { images?: ArticleImage[]; failed?: number; code?: string; message?: string };
      if (!res?.ok) throw new ApiError((json.code ?? "provider_error") as "provider_error", json.message ?? "画像を作れませんでした。もう一度お試しください");
      return { images: json.images ?? [], failed: json.failed ?? 0 };
    },

    runAioCheck: async (articleId) => {
      this.requireUser();
      const json = await this.post<{ checkId?: string }>(`/api/articles/${encodeURIComponent(articleId)}/aio-check`, {}, "AIOのチェックができませんでした。もう一度お試しください");
      const check = this.state.db.aioChecks.find((c) => c.id === json.checkId);
      if (!check) throw new ApiError("not_found", "チェックの結果を読み込めませんでした。再読み込みしてください");
      return check;
    },

    saveAioAnswers: async (checkId, answers) => {
      this.requireUser();
      const { error } = await this.client.from("aio_checks").update({ answers }).eq("id", checkId);
      if (error) throw toApiError(error, "答えを保存できませんでした");
      this.set({ db: { ...this.state.db, aioChecks: this.state.db.aioChecks.map((c) => (c.id === checkId ? { ...c, answers } : c)) } });
    },

    applyAioCheck: async (checkId) => {
      this.requireUser();
      const check = this.state.db.aioChecks.find((c) => c.id === checkId);
      if (!check) throw new ApiError("not_found", "チェックが見つかりません");
      const json = await this.post<{ versionId?: string }>(
        `/api/articles/${encodeURIComponent(check.articleId)}/aio-check/apply`,
        { checkId },
        "記事に反映できませんでした。答えは残っています",
      );
      const v = this.state.db.versions.find((x) => x.id === json.versionId);
      if (!v) throw new ApiError("not_found", "新しい内容を読み込めませんでした。再読み込みしてください");
      return v;
    },

    generateImageIdeas: async (articleId) => {
      this.requireUser();
      const res = await fetch(`/api/articles/${encodeURIComponent(articleId)}/image-ideas`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idempotencyKey: crypto.randomUUID() }),
      }).catch(() => null);
      const json = (await res?.json().catch(() => ({}))) as { code?: string; message?: string };
      await this.load();
      if (!res?.ok) throw new ApiError((json.code ?? "provider_error") as "provider_error", json.message ?? "画像の提案を作れませんでした。もう一度お試しください");
    },

    saveVersion: async (articleId, input: { title: string; body: Block[]; outline?: { heading: string }[] }, expectedLock) => {
      this.requireUser();
      const a = this.article(articleId);
      if (a.lockVersion !== expectedLock) throw new ApiError("conflict", "別の画面で、この記事が先に直されました");
      const { db } = this.state;
      const base = db.versions.find((v) => v.id === a.currentVersionId);
      // 要確認箇所の確認結果は、同じ箇所が残っていれば引き継ぐ
      const prev = db.factChecks.filter((f) => f.versionId === base?.id);
      const factChecks = extractFactChecks(input.body, "new").map((c) => ({
        excerpt: c.excerpt,
        kind: c.kind,
        status: prev.find((p) => p.excerpt === c.excerpt)?.status ?? "unchecked",
      }));
      // 新しい版の id はDBが決め、記事の current_version_id にも入れる
      const next = this.transition(a, { type: "edit", newVersionId: "new" });
      const versionId = await this.saveChange(a, next, {
        version: {
          title: input.title,
          title_candidates: base?.titleCandidates ?? [input.title],
          outline: input.outline ?? base?.outline ?? [],
          body: input.body,
          answers: base?.answers ?? [],
          parent_version_id: base?.id ?? null,
          generation_settings: { sample: base?.isSample ?? false, edited: true, ...carriedSettings(base) },
        },
        factChecks,
      });
      await this.load();
      const version = this.state.db.versions.find((v) => v.id === versionId);
      if (!version) throw new ApiError("not_found", "前の内容が見つかりません");
      return { article: this.article(articleId), version };
    },

    restoreVersion: async (articleId, versionId, expectedLock) => {
      const v = this.state.db.versions.find((x) => x.id === versionId && x.articleId === articleId);
      if (!v) throw new ApiError("not_found", "前の内容が見つかりません");
      return this.api.saveVersion(articleId, { title: v.title, body: v.body, outline: v.outline }, expectedLock);
    },

    setFactCheck: async (factCheckId: string, status: FactCheckStatus) => {
      const user = this.requireUser();
      const { error } = await this.client
        .from("fact_checks")
        .update({ status, checked_by: user.id, checked_at: new Date().toISOString() })
        .eq("id", factCheckId);
      if (error) throw toApiError(error);
      await this.load();
    },

    setFactChecks: async (factCheckIds: string[], status: FactCheckStatus) => {
      const user = this.requireUser();
      if (!factCheckIds.length) return;
      const { error } = await this.client
        .from("fact_checks")
        .update({ status, checked_by: user.id, checked_at: new Date().toISOString() })
        .in("id", factCheckIds);
      if (error) throw toApiError(error);
      await this.load();
    },

    requestReview: async (articleId) => {
      const a = this.article(articleId);
      await this.writeArticle(a, this.transition(a, { type: "request_review" }));
      await this.load();
    },

    review: async (articleId, decision: ReviewDecision, comment) => {
      const user = this.requireUser();
      const a = this.article(articleId);
      if (user.role !== "coach") throw new ApiError("forbidden", "コメントはコタム担当者が行います");
      const versionId = a.reviewRequestedVersionId ?? a.currentVersionId;
      if (!versionId) throw new ApiError("invalid_state", "確認する版がありません");
      const next = decision === "comment" ? null : this.transition(a, { type: decision === "approved" ? "approve" : "request_changes" });
      await this.saveChange(a, next, { review: { version_id: versionId, reviewer_name: user.name, comment, decision } });
      await this.load();
    },

    markPublished: async (articleId, url) => {
      const a = this.article(articleId);
      await this.writeArticle(a, this.transition(a, { type: "publish", url, at: new Date().toISOString() }));
      await this.load();
    },

    updateOrganization: async (orgId, patch) => {
      const row: Record<string, unknown> = {};
      if (patch.reviewPolicy) row.review_policy = patch.reviewPolicy;
      if (patch.monthlyGenerationLimit !== undefined) row.monthly_generation_limit = patch.monthlyGenerationLimit;
      if (patch.name) row.name = patch.name;
      const { data, error } = await this.client.from("organizations").update(row).eq("id", orgId).select("id");
      if (error) throw toApiError(error);
      if (!data?.length) throw new ApiError("forbidden", "設定を変更できるのはコタム担当者です");
      await this.load();
    },

    addTheme: async (orgId, input) => {
      const sortOrder = this.state.db.themes.filter((t) => t.organizationId === orgId).length + 1;
      const { error } = await this.client.from("themes").insert({
        organization_id: orgId,
        target_month: fromMonth(this.state.month),
        title: input.title,
        reader_problem: input.readerProblem,
        message: input.message,
        sort_order: sortOrder,
        source: "coach",
      });
      if (error) throw toApiError(error);
      await this.load();
    },

    saveProfile: async (orgId, profile: CompanyProfile) => {
      // 内容を変えたら、顧客の確認を取り直す。記入例は新しい内容で作り直す
      const { questionExamples: _old, ...fresh } = profile;
      void _old;
      const { data, error } = await this.client.from("organizations").update({ profile: fresh, profile_approved_at: null }).eq("id", orgId).select("id");
      if (error) throw toApiError(error);
      if (!data?.length) throw new ApiError("forbidden", "プロフィールを編集できるのはコタム担当者です");
      await this.load();
    },

    runMentionCheck: async (orgId) => {
      this.requireUser();
      await this.post(`/api/organizations/${encodeURIComponent(orgId)}/mention-check`, {}, "AIに聞けませんでした。少し待ってからもう一度お試しください");
    },

    checkAiReadable: async (orgId, siteUrl) => {
      this.requireUser();
      const res = await fetch(`/api/organizations/${encodeURIComponent(orgId)}/site-check`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteUrl }) }).catch(() => null);
      const json = ((await res?.json().catch(() => ({}))) ?? {}) as { result?: AiReadableResult; code?: string; message?: string };
      if (!res?.ok || !json.result) throw new ApiError((json.code ?? "provider_error") as "provider_error", json.message ?? "調べられませんでした。少し待ってからもう一度お試しください");
      return json.result;
    },

    searchConsoleAccount: async () => {
      const res = await fetch("/api/search-console-account").catch(() => null);
      const json = ((await res?.json().catch(() => null)) ?? null) as { email?: string | null } | null;
      return json?.email ?? null;
    },

    connectSearchConsole: async (orgId, siteUrl) => {
      this.requireUser();
      const json = await this.post<{ connected?: boolean; message?: string }>(`/api/organizations/${encodeURIComponent(orgId)}/search-console`, { siteUrl }, "つなげませんでした。少し待ってからもう一度お試しください");
      return { connected: !!json.connected, message: json.message };
    },

    renameOrganization: async (orgId, name) => {
      this.requireUser();
      const res = await fetch(`/api/organizations/${encodeURIComponent(orgId)}/name`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      }).catch(() => null);
      const json = ((await res?.json().catch(() => ({}))) ?? {}) as { code?: string; message?: string };
      if (!res?.ok) throw new ApiError((json.code ?? "save_failed") as "save_failed", json.message ?? "保存できませんでした");
      await this.load();
    },

    renameSelf: async (name) => {
      this.requireUser();
      const clean = normalizePersonName(name);
      if (!clean) throw new ApiError("save_failed", "お名前は1〜30文字で入れてください");
      const { error } = await this.client.auth.updateUser({ data: { name: clean } });
      if (error) throw new ApiError("save_failed", "保存できませんでした。少し待ってからもう一度お試しください");
      await this.load();
    },

    accountEmail: async () => {
      const { data } = await this.client.auth.getUser();
      return data.user?.email ?? null;
    },

    setNewsletterOptOut: async (optOut) => {
      const user = this.requireUser();
      const { error } = optOut ? await this.client.from("newsletter_optouts").upsert({ user_id: user.id }) : await this.client.from("newsletter_optouts").delete().eq("user_id", user.id);
      if (error) throw toApiError(error);
      await this.load();
    },

    setNextWritingDay: async (orgId, day) => {
      const user = this.requireUser();
      const { error } =
        day === null
          ? await this.client.from("writing_plans").delete().eq("user_id", user.id)
          : await this.client.from("writing_plans").upsert({ user_id: user.id, organization_id: orgId, planned_on: day, reminded_on: null, updated_at: new Date().toISOString() });
      if (error) throw toApiError(error);
      await this.load();
    },

    sendTestNewsletter: async () => {
      this.requireUser();
      const json = await this.post<{ to?: string }>("/api/newsletter/test", {}, "送れませんでした。少し待ってからもう一度お試しください");
      return { to: json.to ?? "" };
    },

    refreshSearchConsole: async (orgId) => {
      this.requireUser();
      const res = await fetch(`/api/organizations/${encodeURIComponent(orgId)}/search-console/refresh`, { method: "POST" }).catch(() => null);
      const json = ((await res?.json().catch(() => null)) ?? null) as { refreshed?: boolean } | null;
      if (json?.refreshed) await this.load();
    },

    readImport: async (orgId, text) => {
      this.requireUser();
      const json = await this.post<{ items?: { label: string; text: string }[] }>(`/api/organizations/${encodeURIComponent(orgId)}/knowledge-import`, { text }, "読み取れませんでした。もう一度お試しください");
      return json.items ?? [];
    },

    saveKnowledgeNotes: async (orgId, items) => {
      const user = this.requireUser();
      const { error } = await this.client.from("knowledge_notes").insert(items.map((x) => ({ organization_id: orgId, source: "ai_import", label: x.label, text: x.text, created_by: user.id })));
      if (error) throw toApiError(error, error.message?.includes("limit_reached") ? "覚えられる数（200件）に達しました。古いものを消してください" : "保存できませんでした");
      await this.load();
    },

    deleteKnowledgeNote: async (noteId) => {
      this.requireUser();
      const { error } = await this.client.from("knowledge_notes").delete().eq("id", noteId);
      if (error) throw toApiError(error, "消せませんでした");
      await this.load();
    },

    addBlogArticle: async (orgId, input) => {
      this.requireUser();
      const { error } = await this.client.from("reference_articles").insert({ organization_id: orgId, title: input.title, body: input.body, url: input.url, usable_for_ai: true });
      if (error) throw toApiError(error, "保存できませんでした");
      await this.load();
    },

    ensureQuestionExamples: async (orgId) => {
      this.requireUser();
      const org = this.state.db.organizations.find((o) => o.id === orgId);
      if (!org?.profile || org.profile.questionExamples) return;
      await this.post(`/api/organizations/${encodeURIComponent(orgId)}/question-examples`, {}, "記入例を作れませんでした");
    },

    buildProfileFromHearing: async (orgId) => {
      this.requireUser();
      await this.post(`/api/organizations/${encodeURIComponent(orgId)}/profile-from-hearing`, {}, "会社の情報をまとめられませんでした。もう一度お試しください");
    },

    approveProfile: async (orgId) => {
      const { error } = await this.client.rpc("approve_profile", { p_organization_id: orgId });
      if (error) throw toApiError(error);
      await this.load();
    },

    saveCoachingNote: async (orgId, input, internalNote) => {
      const target_month = fromMonth(this.state.month);
      const { error } = await this.client.from("coaching_notes").upsert(
        {
          organization_id: orgId,
          target_month,
          focus: input.focus,
          audience: input.audience,
          purpose: input.purpose,
          avoid: input.avoid,
          client_visible_note: input.clientVisibleNote,
        },
        { onConflict: "organization_id,target_month" },
      );
      if (error) throw toApiError(error);
      const { error: ie } = await this.client
        .from("coaching_internal_notes")
        .upsert({ organization_id: orgId, target_month, note: internalNote, updated_at: new Date().toISOString() }, { onConflict: "organization_id,target_month" });
      if (ie) throw toApiError(ie);
      await this.load();
    },

    addReferenceArticle: async (orgId, input) => {
      const { error } = await this.client.from("reference_articles").insert({
        organization_id: orgId,
        title: input.title,
        body: input.body,
        url: input.url || null,
        published_on: input.publishedOn || null,
        usable_for_ai: input.usableForAi,
      });
      if (error) throw toApiError(error);
      await this.load();
    },

    setReferenceUsable: async (refId, usableForAi) => {
      const { error } = await this.client.from("reference_articles").update({ usable_for_ai: usableForAi }).eq("id", refId);
      if (error) throw toApiError(error);
      await this.load();
    },
  };

  readonly actions = {
    setSim: () => {},
    /** 「もう一度ログイン」：ログイン画面へ。戻り先は今の画面 */
    login: () => {
      // セッションを読み直すため、画面遷移ではなくページごと読み込む
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    },
    logout: () => {
      const form = document.createElement("form");
      form.method = "post";
      form.action = "/auth/signout";
      document.body.appendChild(form);
      form.submit();
    },
    resetDemo: () => {},
  };
}
