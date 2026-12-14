import { cookies } from "next/headers";
import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { getInvitation } from "@/lib/auth/invitations";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AcceptInvite } from "./AcceptInvite";
import { INVITE_EMAIL_COOKIE } from "./cookie";
import { InviteCodeEntry } from "./InviteCodeEntry";
import { maskEmail } from "@/lib/auth/invitations";
import { MockInvite } from "./MockInvite";

/** 招待リンクの受け先。期限（7日）と使用済みはサーバーとDBで検査する */
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  if (!isSupabaseConfigured()) return <MockInvite />;
  const { token } = await params;
  const inv = await getInvitation(token);

  if (inv.status === "expired") {
    return (
      <main className="page max-w-xl">
        <EmptyState mood="sad" title="招待リンクの有効期限が切れています">お手数ですが、担当者に招待の再送をご依頼ください。</EmptyState>
      </main>
    );
  }
  if (inv.status === "used") {
    // このブラウザで受け付けたばかりなら、番号を入れる欄を出す（使用済みの案内を出さない）
    const accepted = (await cookies()).get(INVITE_EMAIL_COOKIE)?.value;
    if (accepted) return <InviteCodeEntry email={accepted} maskedEmail={maskEmail(accepted)} />;
    return (
      <main className="page max-w-xl">
        <EmptyState
          mood="sad"
          title="この招待リンクはすでに使われています"
          action={
            <Link href="/login" className="btn-primary">
              ログイン画面へ
            </Link>
          }
        >
          招待の受け付けは済んでいます。ログイン画面から、招待されたメールアドレスでログインしてください。
        </EmptyState>
      </main>
    );
  }
  if (inv.status !== "valid" || !inv.organizationName || !inv.maskedEmail) {
    return (
      <main className="page max-w-xl">
        <EmptyState mood="sad" title="この招待リンクは使えません">リンクが正しいか確認するか、担当者にお問い合わせください。</EmptyState>
      </main>
    );
  }
  return <AcceptInvite token={token} organizationName={inv.organizationName} maskedEmail={inv.maskedEmail} letter={inv.letter} />;
}
