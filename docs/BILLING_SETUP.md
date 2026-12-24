# 有料プラン（Stripe）の準備と確かめ方

条件は docs/DECISIONS.md（2026-11-07・2026-11-09）。コードは src/lib/billing/、画面は /signup・/signup/done・マイページの「お支払い」・/admin/billing。

## 入れるもの

| どこ | 名前 | 値 |
|---|---|---|
| Vercel（本番） | STRIPE_SECRET_KEY | テストのあいだは sk_test_…、受付開始のときに sk_live_… |
| Vercel（本番） | SIGNUP_OPEN | 本番の鍵で受付を始めるとき `on` |
| Vercel（本番） | NEXT_PUBLIC_SIGNUP_OPEN | 入口ページに申し込みのボタンを出すとき `on` |
| Supabase（東京） | SQL | supabase/migrations/20261109150000_billing.sql |

Stripe の画面での設定は要らない。料金（lookup_key `aio_erabare_monthly_55000_jpy`）・カスタマーポータルの設定・Webhook の届け先（/api/stripe/webhook）は、最初の申し込みのときにアプリが作る（/admin/billing のボタンでも作れる）。テストと本番は別々に作られる。

## テストモードで通す

1. @co-tam.co.jp のアドレス（例 tamura+pay1@co-tam.co.jp）で /signup から申し込む。番号は Gmail で読む
2. 最終確認で条件を見て同意 → Stripe の画面でカード 4242 4242 4242 4242・期限は未来・CVC 何でも
3. /signup/done で「お試し中」。マイページの「お支払い」に初回の請求日が出る
4. マイページ →「カード・解約・領収書」→ 解約 → マイページに「お試し中（解約の手続き済み）」
5. 期限切れ・支払い失敗は Stripe のテストクロック、またはサブスクリプションを API で止めて、/admin/billing と画面の案内（AIが止まる）を見る

## 2026-12-19 に通した結果（テストモード、田村さんのパソコンの開発画面）

- 申し込み→番号→最終確認→Stripe（「7日間無料、その後¥55,000/月、12月26日以降」）→お試し中→ポータルで解約→「お試し中（解約の手続き済み）」まで通した
- テストクロックで、8日目に55,000円の請求・支払い成功→ご利用中、カード失敗→past_due（マイページに「カードでのお支払いができていません」）→再試行が尽きて自動解約→「ご契約が終わっています／もう一度申し込む」、AIは止まる（entitled=false）。Webhook 17件すべて処理
- Stripe アカウントは「AIOえらばれ帳」の名前・サイト・明細表記に直し、タイムゾーンを Asia/Tokyo に。2024-07 からの決済・入金の一時停止は、セキュリティ申告を出して Stripe の審査待ち
- 申し込む社長役の採点（scripts/role-test/roles/buyer.md、画面11枚）GPT 9.1→9.6、Gemini 9.4→9.7

## 本番の受付を始める手順

1. Stripe の審査が終わり、一時停止が解けたことを確かめる（ダッシュボードの「要対応」が0件・決済が有効）。2026-12-24 に API で確認ずみ：charges_enabled・payouts_enabled とも true、要対応なし
2. 田村さんが Stripe の本番の秘密鍵を Vercel の STRIPE_SECRET_KEY に貼る（鍵はチャット・Git に出さない）
3. SIGNUP_OPEN と NEXT_PUBLIC_SIGNUP_OPEN を `on` にして本番を出し直す。NEXT_PUBLIC_SIGNUP_OPEN で、入口ページ・試すページ・よくある質問・/about と構造化データ・読みもの2本の「準備中」の文が受付中の文に替わる（src/lib/about.ts の SALES_STATUS ほか）
4. 最初の申し込みで本番の料金・ポータル・Webhook の届け先が作られる。Stripe の画面で Webhook が届いていることを確かめる
5. 支払い失敗のあとの再試行回数・回数が尽きたときの扱い（解約／未払いのまま）と、Stripe Climate（売上の1%寄付、いまオン）を決める

## 未確認

- 適格請求書（インボイス）の登録番号を Stripe の請求書に載せるか（田村さんに確認）
- 本番の鍵に切りかえる日と、受付開始の日
