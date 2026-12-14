// 「ブログに載せる」を、ホームページの担当の方や制作会社にお願いするときに送る文面。
// 受け取った人はログインできないことが多いので、タイトル・説明文・本文と載せ方を、この文面だけで渡す
// （2026-12-14 社長役の採点「サイトに載せる最後の作業を一人で終える自信がない」）。

export interface PublishPackageInput {
  title: string;
  description: string;
  /** 見出しに印のついた本文（blocksToMarkedText） */
  body: string;
  /** 会社名（なければ省く） */
  company?: string;
}

export function publishPackageSubject(title: string): string {
  return `ブログに載せてください：${title}`;
}

export function publishPackage({ title, description, body, company }: PublishPackageInput): string {
  return [
    `${company ? `${company}の` : ""}ホームページのブログに、下の記事を載せていただけますか。`,
    "",
    "【載せ方】",
    "1. ブログの管理画面で「新しく書く」を開く（WordPress なら「投稿」→「新規投稿を追加」）",
    "2. 【タイトル】をタイトルの欄に、【本文】を本文の欄に貼る（「■」「▼」の行は見出しにしてください。■が大きい見出し、▼が小さい見出しです）",
    "3. 【説明文】は「抜粋」や「メタディスクリプション」の欄があれば貼る（無ければ不要です）",
    "4. 公開したら、そのページのアドレス（URL）を返信で教えてください",
    "",
    "【タイトル】",
    title,
    "",
    "【説明文】",
    description,
    "",
    "【本文】",
    body,
  ].join("\n");
}
