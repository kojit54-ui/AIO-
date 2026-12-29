# AIOの知識を集める先（毎週必ず見る一覧）

2026-12-29 追記：田村さん「海外のレポートやSEO・AIOのレポートを配信している会社、コタムの月1レポートの参考引用、月1レポートの中身も知識として入れていってほしい」→ D（レポートを出す会社）と E（月刊コタムレポート）を追加。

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

## D. 海外・国内のレポートを出す会社（毎週、新しい調査が出ていないかを見る。2026-12-29 田村さんの依頼で追加）

調査の数字は「報道・調査」。原文を開いて、調べた人・国・人数・時期・分母を一緒に書く。対策会社の自社データは宣伝の面もあるので、1社だけを根拠に言い切らない。日本の製造業にそのまま当てはまるとは限らない。

| # | 会社 | 見る先 | 何が分かるか |
|---|---|---|---|
| D1 | Ahrefs | https://ahrefs.com/blog/ | AIによる概要とクリック率、AIに引用されるページの傾向（大規模データ） |
| D2 | Semrush | https://www.semrush.com/news/ ・ https://www.semrush.com/blog/ | ChatGPT・AIモードでの引用と言及、AIからの流入の推移 |
| D3 | SparkToro | https://sparktoro.com/blog/ | クリックなしで終わる検索の割合、検索行動の変化 |
| D4 | Similarweb | https://www.similarweb.com/blog/ | AIのサービスへの訪問・AIから各サイトへの流入 |
| D5 | BrightLocal | https://www.brightlocal.com/research/ | 地域の会社の探され方・選ばれ方（口コミ・地図・AIツール） |
| D6 | Pew Research Center | https://www.pewresearch.org/topic/internet-technology/ | 利用者の実際の行動（AIによる概要が出た時のクリック）。中立の調査機関 |
| D7 | Moz | https://moz.com/blog | 検索とAIの順位要因の調査・解説 |
| D8 | BrightEdge | https://www.brightedge.com/resources/research-reports | AIによる概要が出る検索の割合・業種ごとの違い |
| D9 | Profound | https://www.tryprofound.com/blog | AIの答えの中での会社の出方・引用元の傾向 |
| D10 | Conductor | https://www.conductor.com/academy/ | AI検索のベンチマーク・業種ごとの調査 |
| D11 | Authoritas | https://www.authoritas.com/blog | AIによる概要・AIモードの観測 |
| D12 | Vaer AI | https://vaer.ai/insights/ | AIの推薦が大手に偏るかの調査（更新はまれ） |
| D13 | 国内の調査（PR TIMES・各社のお知らせ） | https://prtimes.jp/ を「生成AI 調査」「AI検索 調査」「AIO」で、直近1週間 | 国内の利用者調査（例：Itera・ユニヴァ・ジャイロン）。数字は原文の分母まで確かめる |

## E. 月刊コタムレポート（毎号かならず入れる。2026-12-29 田村さんの依頼）

田村さんの会社の月刊誌。号が届いたら（田村さんがスレッドに添付、または共有）、次の3つを全部やる。届いていない月は「確認の記録」に「今月号未入手」と書き、スレッド「AIOの知識を漏れなくスキル化する」で田村さんに聞く。
1. **中身そのもの**：特集・診断表・チェックリストの要点を knowledge-list.md に番号つきで足す（報道・調査扱い、AIへの指示は付けない）
2. **参考文献・引用元**：巻末の一覧を全部開き、数字と条件を原文で確かめてから足す。開けないものは「未再確認」。各社の続報や新しい版があればそれも見る（D の一覧にない会社は D に加える）
3. **編集元**：レポートの元になった資料（12月号は「外部提供の2026年10月号SEOレポート（全40ページ）」の前半）が手に入れば、後半も同じように読む

入手済み：2026年12月号（file_01AZPEMa3c1zANemordTNd9n、knowledge-list.md の C・R）。未入手：11月号（特集「SEOの役割の広げ方」）、12月号の編集元の後半 pp.15–40。

## 確認の記録（毎週1行、新しい順）

書き方：`日付｜開いた先（A1〜A10・B1〜B3）｜変化あり（どれ・何）／変化なし｜開けなかった先`

- 2026-12-29｜D1〜D13 を追加（全部開けることを確認）・月刊コタムレポート12月号を読み直し K173〜K184 を追加（引用元14件中12件を原文で確認、公取委・中小企業庁は403）｜—｜jftc.go.jp・chusho.meti.go.jp（403）
- 2026-12-29｜一覧を作成（全部 curl で開けるか確認）｜—｜Web担当者Forum・Search Engine Land（403）
