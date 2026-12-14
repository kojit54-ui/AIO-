# WordPress への直接投稿（有料オプション・準備中）

2026-12-14 田村さん「WordPressに直接投稿する、も課金にしたいので裏で開発をすすめて」。いまは画面に出さず、仕組みだけある。

## できること
- お客様の WordPress に、記事を **下書き** で送る（公開はお客様が WordPress の画面で見て押す）
- 2回目からは同じ下書きを上書きする（同じ記事が2つできない）
- タイトル・本文（h2/h3/p/ul/ol だけの HTML）・抜粋（検索結果の説明文）を送る。画像はまだ送らない

## しくみ
- WordPress の REST API（`/wp-json/wp/v2`）と「アプリケーションパスワード」（WordPress 5.6 以上の標準機能。ユーザー → プロフィール → アプリケーションパスワード）。ログインのパスワードは預からない
- パスワードは AES-256-GCM で暗号にして `wordpress_links` に保存（鍵は Vercel の `WORDPRESS_SECRET_KEY` だけ）。この表はお客様の画面から読めない。つながっているかは `wordpress_link_status(org)` で見る
- どの記事をどの下書きに送ったかは `wordpress_posts`（会社の人は読める）
- サーバーから外へつなぐので、https・ふつうのドメインだけ通し（IP・localhost は断る）、転送には付いていかない
- コード：src/lib/wordpress/（client.ts・secret.ts・server.ts）、API：`POST/DELETE /api/organizations/[id]/wordpress`、`POST /api/articles/[id]/wordpress`

## 出すときにやること（料金が決まってから）
1. 本番DBに supabase/migrations/20261214120000_wordpress_posting.sql を流す（田村さんの返事が要る）
2. Vercel に `WORDPRESS_SECRET_KEY`（`openssl rand -base64 32` の値）と `WORDPRESS_POSTING=on` を足す
3. 有料オプションを契約した会社だけ使えるようにする（Stripe の商品と org_billing に印を足す。未実装）
4. 画面：マイページに「WordPress とつなぐ」（サイトのアドレス・ユーザー名・アプリケーションパスワード）、記事の「ブログに載せる」の `PAID_PUBLISH_OPTIONS` の wordpress を enabled にして、押したら下書きを作り、編集画面のリンクを出す
5. 本物の WordPress（テスト用サイト）で、つなぐ→下書き→上書き→公開→URL登録まで通す
