"use client";

import { CodeForm } from "@/app/login/EmailLogin";
import { LoginStage } from "@/components/landing";

/** 招待を受け付けたあと：メールの6桁の番号を、この画面で入れてもらう */
export function InviteCodeEntry({ email, maskedEmail }: { email: string; maskedEmail: string }) {
  return (
    <LoginStage mood="joy" compact title="受け付けました！" lines={["メールに届いた6桁の番号を、下に入れてください。", "待ってますね！"]}>
      <div className="card space-y-4 p-6">
        <div className="space-y-1">
          <p className="text-sm text-muted">送り先</p>
          <p className="break-all text-lg font-black">{maskedEmail}</p>
        </div>
        <ol className="space-y-1.5 text-sm">
          {["メールを開く（数分で届きます）", "本文の6桁の番号を見る", "この画面に戻って、下の欄に入れる"].map((t, i) => (
            <li key={t} className="flex items-start gap-2">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-black text-brand-dark">{i + 1}</span>
              <span className="font-bold">{t}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted">メールを見ているあいだも、この画面はそのまま残ります。番号のかわりに、メールの中の「ログインする」を押しても入れます。</p>
        <CodeForm email={email} next="/" />
      </div>
    </LoginStage>
  );
}
