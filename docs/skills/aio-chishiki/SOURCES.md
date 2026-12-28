# AIOの知識を集める先（毎週必ず見る一覧）

2026-12-29 田村さん「どこから知識を足すのか？収集方法が非常に大切」。それまでは毎週の定期作業が、その都度 Web 検索で探すだけで、見る先が決まっていなかった。見落としを防ぐため、毎週この一覧を上から全部開き、最後の「確認の記録」に1行残す。
クラウドから開けるかは 2026-12-29 に curl で確かめた（403 は Web 検索で中身を確かめる）。

## A. 公式（毎週かならず開く。変化があれば AIO.md・知識表・スキルへ）

| # | 見る先 | 何が分かるか |
|---|---|---|
| A1 | Google 検索セントラル ブログ https://developers.google.com/search/blog | 検索とAIの機能の発表（日本語版は ?hl=ja） |
| A2 | Google 検索のドキュメント更新履歴 https://developers.google.com/search/updates | ガイド（AI最適化ガイドなど）の書き換え。黙って変わることがあるので必ず見る |
| A3 | Google 検索ステータス https://status.search.google.com/ | コアアップデートの開始・終了（この間は数字を比べない） |
| A4 | Google 公式ブログの検索 https://blog.google/products/search/ | AIによる概要・AIモードの新機能 |
| A5 | Search Console ヘルプ「検索の生成AI設定」 https://support.google.com/webmasters/answer/16908024 | 生成AIの掲載結果・設定の変化 |
| A6 | OpenAI のロボットの説明 https://platform.openai.com/docs/bots | OAI-SearchBot・GPTBot・ChatGPT-User の扱い |
| A7 | ChatGPT のリリースノート https://help.openai.com/en/articles/6825453-chatgpt-release-notes | ChatGPT の検索・買い物・企業の紹介の変化 |
| A8 | Anthropic のロボットの説明 https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler | Claude-SearchBot・ClaudeBot・Claude-User |
| A9 | Perplexity のロボットの説明 https://docs.perplexity.ai/guides/bots と ブログ https://www.perplexity.ai/hub/blog | PerplexityBot・引用の仕組みの変化 |
| A10 | Bing ウェブマスターのブログ https://blogs.bing.com/webmaster | Copilot・Bing の AI 回答、IndexNow |

## B. 報道・調査（毎週ざっと見て、公式の原文で確かめてから使う）

| # | 見る先 | 使い方 |
|---|---|---|
| B1 | 海外SEO情報ブログ https://www.suzukikenichi.com/blog/ | 国内向けの解説。Google の発表の見落とし確認に使い、根拠は必ず公式の原文にする |
| B2 | Search Engine Roundtable https://www.seroundtable.com/ | 検索の変化の速報。公式でない観測が多いので「報道・未確認」で扱う |
| B3 | Web 検索「AIO 事例」「LLMO 調査」「AIによる概要 クリック率 調査」（直近1週間） | 国内のAIOの実績・調査。対策会社の宣伝記事だけを根拠にしない。数字は出典・調べた人・時期・国と一緒に |

開けなかったもの（403）：Web担当者Forum・Search Engine Land。読む必要があれば Web 検索で記事を探して確かめる。

## C. このプロジェクトの中から入ってくるもの

| # | どこから | 使い方 |
|---|---|---|
| C1 | 毎週月曜10:37の測定（/mnt/project-files/aio-monitor/日付.json） | AIが実際に引用したページの題名・中身の傾向を、翌週の知識と読みものの候補に回す |
| C2 | 毎日の読みもの書きで開いた公式ページ | 変化に気づいたら knowledge-list.md に足す |
| C3 | 田村さんにいただく資料（動画・資料・記事・月刊コタムレポート） | 報道・調査として扱い、AIへの指示には付けない。転載禁止のものは考え方だけ |
| C4 | 他社AIOサービスの調査（docs/COMPETITOR_RESEARCH.md） | 社内用。他社名・料金は外に出さない |

## 確認の記録（毎週1行、新しい順）

書き方：`日付｜開いた先（A1〜A10・B1〜B3）｜変化あり（どれ・何）／変化なし｜開けなかった先`

- 2026-12-29｜一覧を作成（全部 curl で開けるか確認）｜—｜Web担当者Forum・Search Engine Land（403）
