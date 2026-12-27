import { redirect } from "next/navigation";
import { EmptyState } from "@/components/ui";
import imageGuide from "@/lib/ai/imageGuide.json";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";

// 画像を作る時のAIへの頼み方（スキル「shizen-na-gazou」「design-no-hikidashi」から取り入れた決まり）を、
// 全社管理者が管理画面から確かめる画面。中身は src/lib/ai/imageGuide.json で、
// お客様の記事の画像の提案・画像づくりと、読みものの写真（scripts/column/photo.mjs）が同じものを使う。

export const dynamic = "force-dynamic";

const fmtDate = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return `${y}年${m}月${day}日`;
};

function RuleList({ title, lead, lines }: { title: string; lead: string; lines: { ja: string; en: string }[] }) {
  return (
    <section className="card space-y-3">
      <div>
        <h2 className="text-lg font-black">{title}</h2>
        <p className="text-sm text-muted">{lead}</p>
      </div>
      <ol className="list-decimal space-y-1.5 pl-5">
        {lines.map((l) => (
          <li key={l.en}>{l.ja}</li>
        ))}
      </ol>
      <details className="text-sm">
        <summary className="cursor-pointer font-bold text-brand-dark">AIに送っている英文を見る</summary>
        <p className="mt-2 rounded-lg bg-brand-soft/40 p-3 font-mono text-xs leading-relaxed break-words">{lines.map((l) => l.en).join(" ")}</p>
      </details>
    </section>
  );
}

export default async function AdminImageRulesPage() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) redirect("/login?next=/admin/image-rules");
    const { data: isAdmin } = await supabase.from("app_admins").select("user_id").eq("user_id", auth.user.id).maybeSingle();
    if (!isAdmin) {
      return (
        <main className="page max-w-4xl">
          <EmptyState mood="sad" title="この画面を表示する権限がありません">全社管理者だけが使えます。</EmptyState>
        </main>
      );
    }
  }

  return (
    <main className="page max-w-4xl space-y-4">
      <div className="space-y-2">
        <h1 className="text-2xl font-black sm:text-3xl">画像の決まり</h1>
        <p className="text-muted">
          お客様が記事の画像を作る時と、読みものの写真を作る時に、AIへ必ず付けている決まりです。AIっぽく見えない画像にするため、田村さんのスキルから取り入れています。
        </p>
      </div>

      <section className="card space-y-2">
        <h2 className="text-lg font-black">もとにしたスキル</h2>
        <ul className="space-y-2">
          {imageGuide.sources.map((s) => (
            <li key={s.skill}>
              <span className="font-bold">{s.title}</span>
              <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 font-mono text-xs text-brand-dark">{s.skill}</span>
              <p className="text-sm text-muted">使っている所：{s.usedFor}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">
          {fmtDate(imageGuide.version)}版のスキルから取り入れました。画像を作るAIは変わるのが早いので、{fmtDate(imageGuide.reviewBy)}ごろに同じ場面で描きくらべて見直します。スキルを直した時は、この決まりも合わせて直します。
        </p>
      </section>

      <section className="card space-y-3">
        <div>
          <h2 className="text-lg font-black">画像を考えるAIへの決まり</h2>
          <p className="text-sm text-muted">記事の本文ができた後、見出しごとの画像の案と、AIに渡す頼み方を考えさせる時に付けています。</p>
        </div>
        <ol className="list-decimal space-y-1.5 pl-5">
          {imageGuide.ideaRules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </section>

      <RuleList title="写真で作る時" lead="お客様が「写真」を選んだ時と、読みものの写真に付けています。" lines={imageGuide.photo} />
      <RuleList title="イラストで作る時" lead="お客様が「イラスト」を選んだ時に付けています。「サイトの雰囲気に合わせる」の時は3〜5番だけを付け、色はサイトの雰囲気から3色までにしています。" lines={imageGuide.illustration} />
      <RuleList title="すべての画像に付く決まり" lead="作風の後ろに置き、ほかの指示で上書きされないようにしています。" lines={imageGuide.common} />
    </main>
  );
}
