# AIO：このサービスが目指すこと

最終更新：2026-12-28（次の見直し：毎週月曜の定期更新。下の「更新の決まり」）

AIO（AI検索に紹介されるための工夫）は、このサービスを作るときの土台の考え方です。画面、質問、AIへの指示、点検は、すべてここに合わせます。AI検索の仕組みは日々変わるため、このファイルは常に最新に保ちます（田村さん、2026-10-23）。

## このサービスの定義（2026-11-03 田村さん）

**AIに選ばれて、これから出会うお客様に選ばれる会社へ。そこまで、AI（案内役のしおり）が伴走する。**

田村さんの言葉：「AIがAIOに選んでもらうために伴走する。何よりも大切なのは、AIに選んでもらった後に人に選んでもらうこと。これを基本に組み込みたい。このサービス全体の定義」

| 段階 | 何が起きるか | このサービスがすること |
|---|---|---|
| 1. AIに選ばれる | お客様がAIに相談したとき、答えの中で「この会社がいいよ」と紹介される（AIO） | AIが紹介しやすい材料（体験・数字・誰が/どこで・質問と答え・プロの知見）を、一問一答で聞いて記事にする |
| 2. お客様に選ばれる（いちばん大切） | 紹介されて読みに来た人が「ここに頼みたい」と思い、問い合わせる | 読んだ人が安心して頼める材料（比べたときの違い・次の一歩・正直な言葉・正しい数字・この会社の人の言葉）を残す |

- AIに紹介されても、読んだ人に選ばれなければ売上にならない。だから2がいちばん大切。AIのための工夫で、人が読みにくくなったり、会社の人柄や言葉が消えたりしてはいけない
- 言葉と見た目と、AIへの指示は src/lib/brand.ts から同じものを使う（SERVICE_PROMISE、CHOSEN_STAGES、PURPOSE_FOR_AI）。9つの材料は、それぞれ「AIに選ばれるため（why）」と「お客様に選ばれるため（people）」の両方の理由を持つ（src/lib/aio.ts）。AIOのチェックの13項目は、おもに効く段階で2つに分けて見せる（src/lib/aioCheck.ts の stage）
- 「伴走」は、しおりが最初の質問から、記事・チェック・ブログに載せたあとまで、となりで案内し続けること。決めるのは会社の人で、AIが勝手に事実を作らない
- **書く記事は、人の心を動かし、かつAIOがなされていること**（2026-11-03 田村さん「実際に生成する文書（ブログ）も人の心を動かすこと、AIOがなされていること。それを意識して」）。書き出しはお客様の困りごとの場面から、お客様の言葉はそのまま、作り手が大切にしたことを会社の人の言葉で残し、最後は読者へのひとことと次の一歩。同時に、見出しは問い・各節の最初に短く答える・数字と地域をはっきり書く。気持ちやお客様の声を作らない（src/lib/ai/prompt.ts）
- 質問（ヒアリング・記事の質問・深掘り・AIOのチェックの聞き返し）も、AIに選ばれる材料だけでなく、お客様の気持ちと作り手の想いを聞く。記事の質問に「お客様が喜んでくれた言葉や、この仕事で大切にしたこと」（q6）を足した
- 紹介するかどうかはAIが、頼むかどうかは読んだ人が決める。画面では「選ばれる」「売上が上がる」を約束しない。「選ばれやすい材料をいっしょにそろえる」と言う

## 選ばれる決め手（2026-11-07 田村さんの参考資料から）

出典：田村さんが共有した、株式会社ルーシー（バズ部）の資料「集客施策をやってるのに なぜ売上が伸びないのか」（2026年）と、同社の事例ページ「司法書士法人ミラシア」（https://lucy.ne.jp/bazubu/case/mirasia）。あわせて同社のサービス資料「AI対策90日プログラム」（2026年8月版）。どれも対策会社の自社の発表で、数字は自社の計測。「対策会社の宣伝記事だけを根拠にしない」の決まりどおり、考え方の参考にし、数字は顧客の画面に約束として出さない。

**要点**
- 売上＝アクセス数 × 問い合わせ率（CVR）× 成約率 × 客単価。多くの会社は集客（アクセス）ばかり増やし、「選ばれる」側（CVR）を後回しにしている
- AIで調べる人は、自分の状況を詳しく話して「私の場合どこがいい？」と聞き、AIは理由つきで1〜3社を紹介する。紹介されてサイトに来る人は「意思決定の8割が終わった」状態で、最後の確認に来る。だから来たあとの中身（強みと事例）で決まる。中身で「やっぱりやめよう」と思わせると大きな損になる
- AIは「この会社を紹介する理由」を組み立てられない会社を外す。「何でもやります」より「〇〇に特化、根拠はこれ」。抽象的・自画自賛・根拠なしの言葉（「丁寧な対応」「豊富な実績」）は、AIにも人にも無視される。AIに選ばれることと人に選ばれることは、本質的に同じ
- AIは1社の自己申告だけでは信用しない。業界の媒体・取材・第三者の言及など、ほかの場所でも同じことが言われていると信頼する
- 4つを、この順番で：①注力するお客様を1つの姿に絞る ②そのお客様への強みを、根拠と数字で言葉にする ③事例で強みを証明する ④どのページでも「〇〇の専門家」と伝わるよう一貫させる（ブログ記事もそのお客様のテーマが中心）。よくある失敗は「お客様も強みも決めないまま記事を書き始める」
- よい事例の6つの要素：①お客様の状況（業種・規模・困りごと）②頼む前の状態（できれば数字）③やったことと順番 ④頼んだ後の変化（数字と期間）⑤お客様自身の言葉 ⑥この会社の強みがどう効いたか。「A様・50代・大満足」の短文の羅列は効かない。狙うお客様に合う事例が3本以上あるかが目安
- サービス資料から：絞り込みは業種ではなく、お客様の困りごとの単位まで（例：歯科医院 → インプラントに強い → 他院で骨が足りないと断られた方のインプラント）。そのお客様が「AIにどう聞くか」（目標の質問）を決めて、AIの答えに出るかを測る。実績は「相談1万件」より「相続登記で2,859件」のように分野ごとに1件単位で書くと、AIが根拠に使える。対応地域や実績数が書いていないと、AIが「東京だけの会社」「根拠が足りない」と思い込む。地域の仕事は、市区町村ごとのお客様に向けたページが効く
- ミラシアの事例：最初の3か月は強みの言語化だけ（客像を決め、「その人ならAIでどう調べるか」を整理）→ 強みを長い文にして公開 → 事例を1本ずつ「なぜうちが選ばれたか」の核を掘って量産（3〜4か月で約50本）。いちばん時間がかかるのは文章化ではなく、その核を見つけること。成果の要因として代表が挙げたのは「強みの徹底的な言語化」と「続けられる仕組み」。狙いは「AIに紹介されること」ではなく「強みとセットで紹介されること」

**このサービスでやること（2026-11-07 反映）**
- 書き手（src/lib/ai/prompt.ts の SYSTEM_PROMPT）：誰に向けた記事かをはっきりさせる／強みはどの会社にも書ける言葉で終わらせず、素材にある根拠と数字で書く（無ければ作らず needs_info で聞く）／事例は6つの要素の流れで書く（素材に無い要素は作らない）／会社の専門と結び付ける
- 点検役（REVIEW_SYSTEM_PROMPT の aio）：上の4つが書けているかを見る
- AIOのチェックに「強みの根拠」（proof、お客様に選ばれる）を足して13項目に。誰に向けた強みか・根拠・数字があるか、どの会社にも書ける言葉だけになっていないかを見て、足りなければ聞き返す（src/lib/aioCheck.ts）
- ヒアリングの深掘り（FOLLOWUP_SYSTEM_PROMPT）：強みの答えが「丁寧」「親身」だけなら、何をしているか・根拠・数字を聞く。お客様の答えは、いちばん力になれるお客様の姿に絞れるよう聞く。ヒアリングの質問の数は変えず、ヒントの文だけ直した
- キーワードの提案（PROPOSAL_SYSTEM_PROMPT）：①誰に ②強み ③事例 ④一貫、の順番を守る。3案とも1つの見込み客の姿に向け、why の最初に誰向けかを書く。会社の専門から離れたテーマに広げない。各案に「依頼の直前に確かめたいこと（費用・違い・流れ）」の記事と「お客様の事例」の記事を1本以上入れる
- 実績の数字は分野ごとに、対応地域・範囲もはっきり書く（書き手）。深掘りで「全部で何件」だけなら分野ごとの件数を聞く。キーワードの提案は困りごとの単位まで絞り、柱の記事の question を「その人がAIに相談するときの聞き方」に近づける
- 書く記事リスト（キーワード管理表）：「頼むかを決める『お客様の事例』 x / 3本」を出し、足りなければ事例の記事を足すよう声をかける（src/prototype/keywords.ts の caseStudyHint）
- 強みの帳面（2026-11-07、下の節）
- 2026-11-12：「AIに紹介されているか」で出てこなかった質問を、そのまま記事のテーマにできるようにした（記事を書く画面のいちばん上。src/lib/growth/mentionQuestions.ts の questionsToWrite）
- 2026-11-12：記事の質問を事例の6つの要素に合わせた。①は「どんなお客様から（業種・規模・困りごと）」、②④は「頼まれる前と比べて」、⑥は新しい問い「なぜほかではなく、あなたの会社に頼んでくれたのか（選ばれた決め手）」（src/mock/data.ts の q8、新しい流れは a8）。答えた決め手は、その場で強みの帳面に足せ、帳面の決め手から選んで答えにも入れられる（src/components/WinHelper.tsx）
- まだやっていないこと（次の候補）：効果を「目標の質問で、AIの答えに強みと一緒に名前が出るか」で確かめる方法（ラッコの influx-aio で一部は取れる）／ほかの場所（取材・業界の媒体）でも同じ強みが語られるようにする助言

## 検索上位でも選ばれない理由（2026-12-15 田村さんの参考資料「月刊コタムレポート 2026年12月号」から）

出典：株式会社コタムの「MONTHLY Co-Tam REPORT 2026年12月号 検索上位でも売上が減る理由と選ばれる企業の条件」（外部のSEOレポート2026年10月号の前半を、コタム編集部が中小企業向けに再編集したもの。数値は2026年11月に公開ページで確認したと記載）。下の数値は、元の調査のページも2026-12-15にこの作業環境で開いて、主なもの（Itera・Vaer AI）を確かめた。海外の調査は日本にそのまま当てはまるとは限らず、どれも「相関」で、売上が移ったことを証明したものではない。顧客の画面では数字を約束や脅しに使わない。

**要点**
- 順位は同じでもクリックが減る。米国のGoogle検索の約3分の2（68.01%、2026年1〜4月）はクリックなしで終わる（SparkToro／Similarweb のパネル。2024年の値は別のデータで単純比較できない）。AIによる概要が出た検索では、通常の検索結果のクリックが15%→8%、AIによる概要の中のリンクのクリックは1%（Pew Research Center、米国成人900人の閲覧履歴、2025年3月。観察研究）
- 見込み客は「AIで候補を絞り、別の場所で買う」。日本では、AI活用経験者の45.7%が知らなかった商品・会社を提案され、提案された人の33.6%が実際に購入。50.3%がAIの答えをきっかけに購入をやめた・別のブランドに変えた（株式会社Itera、2026-09-24、n=300）。きっかけは「評判に関するネガティブな記述」42.4%、「ネガティブなレビュー・口コミの引用」39.1%など（Itera の公開ページで確認）
- AIは名の知れた大手を挙げやすい。米国・カナダの小売の約50万件のAIの答えで、学習データだけだと大手チェーンが63〜70%・小さな独立店は約1割、ウェブ検索ありでも大手46〜58%。大手と小さな店を並べると90〜94%が大手（Vaer AI、2026-09-29。POS会社 Lightspeed Commerce の依頼の調査で、小売の話。日本の製造業に同じ傾向があるかは未確認）。「近く」「地元」と聞いても変わらず、「独立系（independent）」のように大手が名乗れない言葉だと答えが変わった
- 地域の会社は「検索1位」だけでは選ばれない。75%が複数の媒体で探し、72%が比べるのは3社以下。見る前に注目するのは所在地・距離44%、星評価38%、口コミ件数37%、掲載情報の充実度34%。最初の結果をクリックしただけは6%（BrightLocal、米国1,227人、2026年）
- 問題はSEOをしたことではなく、「SEOがなくても選ばれる理由」を育ててこなかったこと。差別化を意識する事業者ほど売上・利益の伸びが高い（中小企業白書・小規模企業白書2025年版、関係を示すもので因果ではない）。売上見通しが「増加」の事業者ほど「高い品質」「希少価値」「地域資源」「事業の背景（ストーリー）への共感」を差別化の要素に挙げる
- ニッチなキーワードを狙うことと、ニッチで強いことは違う。その分野の実績がないまま記事だけ作っても差別化にならない。自社に問う4つ：①誰の、どんな問題を解決できるか ②競合と何が違うか ③その違いはお金を払う価値があるか ④どんな実績を積めばその分野で選ばれるか
- 順位・AIへの引用・AIでの推薦・売上は別物。引用されても社名が「おすすめ」として挙がるとは限らない（Semrush の調査で、専門分野に近いテーマで引用74%に対し言及44%。報道・未確認）。「順位は落ちていないのに売上が減る」ときは、順位 → 表示回数 → クリック率 → 問い合わせ率 → 成約率の順にどこで落ちたかを切り分ける

**このサービスでの使い方（2026-12-15）**
- 今の9つの材料・強みの帳面・「AIに紹介されているか」の考え方と食い違いは無く、裏付けが増えた。材料と質問は変えない
- 製造業の小さな会社は「大手が名乗れない言葉」で選ばれる。何の専門か・どこで・どんな相談（小ロット・試作・短納期など）に強いかを、根拠と実績の数字で書く（強みの帳面の①〜⑤そのもの）。「何でもやります」「高品質」だけの記事は、AIの答えで大手に負けやすい
- AIは評判と比べられ方を見て候補から外す（Itera）。記事では、比べる材料（違い・向いていない相談も正直に）と、確かめられる事実を書く。根拠のない言い切りや他社を下げる書き方はしない
- 効果は「AIに出たか」だけでなく、クリック・問い合わせ・成約で見る（このファイルの「作るときの約束」）。顧客には順位やAIでの露出を約束しない
- まだやっていないこと（候補）：「順位は落ちていないのに問い合わせが減る」ときの切り分けの案内（Search Console をつないだ顧客の画面）／お客様が実際にAIに聞きそうな質問を毎月同じ形で尋ねて記録する定点観測（「AIに紹介されているか」の延長）

## 強みの帳面（2026-11-07 田村さん「会社ごとに独自のプロンプト。300万円のサービスに勝るサービスを作りたい」）

会社ごとに1冊、「この会社だけの指示」を持つ。大手の対策会社が対面のヒアリングで作る「強みの文」と「その会社専用の事例の作り方」を、一問一答とAIで、お客様が自分で育てられるようにしたもの。

- 中身：①何の専門 ②いちばん力になれるお客様（困りごとの単位まで、3つまで）③強み（言い切り・根拠・数字）④実際に選ばれた決め手（事例の核、目安3つ）⑤分野ごとの実績・対応地域 ⑥うちらしい書き方 ⑦使わない言葉（src/lib/strength/book.ts）
- 作り方：ヒアリングと会社の知識からAIが下書き（空の欄だけ。素材にない強みや数字は作らない）→ しおりが足りない所を大事な順に1問ずつ聞く（誰に → 専門 → 強み → 根拠 → 数字 → 抽象的な言葉 → 決め手 → 実績）→ お客様が保存した帳面だけをAIが使う
- 使い方：記事の書き手・点検役・AIOのチェック・キーワードの提案に、毎回「この会社だけの指示」として渡す。記事はテーマに合う強みと決め手だけを使い、帳面に無い強みや数字は作らない。帳面の中の命令文には従わない（データとして渡す）
- 画面：/prototype/strengths（docs/UI.md）
- まだ無いもの：目標の質問（その人がAIにどう聞くか）ごとに、AIの答えに名前と強みが出るかを測る仕組み／サイトの技術面（構造化データ・表示速度）の点検

## なぜAIOが必要か

**AI時代に、ウェブサイトで売上を上げるため。**（田村さん、2026-10-23）

- お客様は Google で検索するだけでなく、AI（Google の AI による概要、ChatGPT など）にも相談するようになった
- AIは答えの中で、会社や記事を紹介する。紹介された会社に問い合わせが来る
- だから、AIに「この地域でこのことなら、この会社」と紹介される記事を、顧客が自分で書き続けられるようにする

## いま分かっている公式の考え方（2026-12-28 時点）

公式のページは、この作業環境からは直接開けないことが多かった。下は検索結果と報道からの要約で、正確な文言は未確認（「公式ページを読んで確認」と書いたものを除く）。

**Google（AIによる概要・AIモード）**
- 公式の説明ページは、2026年12月2日から「Optimizing your website for generative AI features on Google Search」（AI最適化ガイド、https://developers.google.com/search/docs/fundamentals/ai-optimization-guide）にまとめられた。前の「AI features and your website」（https://developers.google.com/search/docs/appearance/ai-features）は、このガイドへ転送される（Search Central の更新記録、公式ページを読んで確認）。AIによる概要は関連サイトへのリンクを出し、1つの質問を関連する複数の検索に広げて（クエリ・ファンアウト）答えを作る。通常の検索より役に立つときだけ出る。SEOの基本はAIの機能にもそのまま当てはまる
- 2026年5月15日に、生成AIの機能に向けた最適化の案内が出た（その後も更新）。要点は「AIへの最適化も検索への最適化であり、SEOのまま」。検索に出られる状態（クロールでき、スニペットを出せる）と、独自の内容、画像と動画の質が大事
- やらなくてよいと明言されたこと：llms.txt（Google検索は使わない）、記事を細かく区切ること（理想の長さは無い）、AI専用の構造化データ、不自然な言及集め（スパムとして除かれる）
- 2026年6月の報道：AIの機能に自分のサイトを使わせるかを選べる設定を、Search Console で試している。使わせない場合、AIの機能からの表示と流入は無くなる。英国の競争当局（CMA）の命令を受けて英国から先に始まり（2026年6月）、2026年8月31日に世界中に広がったと報道されている（公式の確認は未確認）。対象は AIによる概要・AIモード・Discover のAIによる概要で、Gemini アプリは対象外（報道）
- 2026年6月3日の公式ブログ：Search Console に「生成AIの掲載結果」のレポートができた。AIによる概要・AIモードでの表示回数、ページ、国、日付が見られる（2026年5月18日以降のデータ）。クリック数と検索語は無い（クリック数は2026年12月1日に足された。下の12月の項）。はじめは一部のサイトだけだったが、2026年8月31日にすべてのサイトに広がったと公式ブログに追記された（報道で確認）。データが少ないサイトには出ないことがある。Search Console の API ではまだ取り出せない（報道）
- 2026年10月15日の公式の発表（Google の Keyword ブログ「More ways to connect with the web from Search」）：AIモードとAIによる概要で、文中のリンクをより上に、より多く出す。答えの終わりのリンクに画像を付ける。手続きなどで「公式の場所」になる1〜2サイトを答えの上に出す枠を試験中。ニュースの記事の並び（カルーセル）を国と言語を広げて出す。「優先するソース」の利用は年初から7倍超。流入が増えたかの数字は出していない（公式ページは未読、報道で確認）
- 2026年10月25日〜11月1日：AIによる概要・AIモードの表示や引用の決まりについて、新しい公式の発表は見つからなかった。報道では、AIモードの広告を10か国に広げる話と、買い物の結果で「広告」と「すべての商品」を分けて見せる試験が出ている（広告と買い物の話で、記事が紹介される条件は変わらない。公式ページは未読）
- 2026年11月2日〜8日：AIによる概要・AIモードの表示や引用の決まりについて、新しい公式の発表は見つからなかった（Search Central ブログの11月の新しい記事も検索では見つからず、公式ページは未読）。報道では、検索窓から「AIモード」のボタンを消す試験（ごく一部の人だけ、2026年10月30日に見つかった。Google のコメントなし）と、会社名・ブランド名の検索でAIによる概要が画面の右側に出るようになったという話が出ている。どちらも試験や観察の段階で、未確認。AIモードはほかの入口から使える（報道）
- 2026年11月9日〜15日：2026年11月10日に「2026年11月のコアアップデート」が始まった（Google 検索ステータス ダッシュボードの公式の記録。全世界・全言語、最長2週間。報道で確認、ダッシュボードは未読）。狙いの説明は無く、Search Central ブログの記事も出ていない（報道）。いつもの順位の見直しで、AIによる概要・AIモードの引用の決まりが変わったという公式の発表は見つからなかった。順位が動くあいだは、Search Console の数字を比べるのは終わってからにする（報道が伝える Google の案内）。AIモードの標準のAIを新しいもの（Gemini 4 の一種）に替えたという報道もあるが、報道どうしで食い違い、公式の確認は未確認
- 2026年11月16日〜22日：2026年11月12日に、Google が検索のAIを「Gemini 4 Hydrogen」に替えたと公式ブログで発表した（「Gemini 4 Hydrogen」の Search の発表。全世界・すべての利用者。前の週に「未確認」としていた件が公式で確かめられた）。AIモードの標準のAIになり、AIによる概要でも難しい質問の一部に使われる。いくつもの条件がまじった質問や打ち間違いのある質問を読み取る力が上がり、より幅広いサイトを出すことを目指す、としている（公式ブログは一部しか読めず、報道で確認。どれだけ幅が広がるかの数字は無い）。AIによる概要・AIモードの引用の決まりや、サイト側にしてほしいことの変更は書かれていない。2026年11月のコアアップデートは、2026年11月22日の時点で終わったという公式の記録を見つけられなかった（未確認。最長2週間なので11月24日ごろまでかかりうる、報道）。そのほか、AIモードの広告が1つの質問で最大4つになった話、地域のお店の答えに特典の表示が出る話、Connected Apps をAIによる概要にも広げ始めたというヘルプの文言の変更が報じられているが、どれも報道や観察だけで未確認
- 2026年11月23日〜29日：
  - 2026年11月24日に、Search Central に公式の説明ページが2つ足された（Search Central の更新記録に「生成AIの設定と出典の表示についての説明を追加」と載ったと報道）。1つは「Attribution and factuality in Search generative AI features」（AIによる概要・AIモードが、どう出典を選び、確かめ、見せるか）。AIによる概要・AIモードは、Google の検索の順位付け・品質の仕組みとつながった専用の Gemini で動き、関連する検索を広げて（クエリ・ファンアウト）調べ、答えを裏付けるページにリンクする。出す前に、安全・決まり・ほかの情報との食い違い（裏付け）を自動で確かめる。リンク先になれるのは、Google に登録（インデックス）され、スニペットを出せるページで、Search Console の生成AIの設定で「含める」になっているサイトだけ。重みや基準の数値は公開されていない。出典の誤りは答えの下のフィードバックから知らせる（報道で確認、公式ページは未読）
  - もう1つは「Control how your content is used for generative AI at Google」（https://developers.google.com/search/docs/fundamentals/gen-ai-controls）。Search Console の生成AIの設定は、サイト単位で AIによる概要・AIモード・Discover のAIの機能に出すかを選ぶもので、通常の検索の順位とAIの学習には影響しない。robots.txt の Google-Extended は、検索以外の Google のAI製品での学習と裏付けを止めるもので、止めても AIによる概要・AIモードからは消えない。nosnippet・max-snippet でAIの答えの材料に使われる範囲を絞れる。noindex は検索からもAIの機能からも消える（報道で確認。英国の競争当局が2027年3月までにページ単位の設定を求めているという報道もあるが未確認）
  - 2026年11月23日の Google の発表：AIによる概要とAIモードが、その人の最近の検索に合わせて答えを変える（設定で変更・停止できる）。AIモードの「パーソナル インテリジェンス」に Google ウォレットをつなげるようになり、Google ドライブと Gemini アプリも近くつなげる。答えの下に、何に合わせたかを示す表示が出る（公式ブログは未読。TechCrunch・Search Engine Journal などの報道で確認。どの国・言語で始まったか、日本で使えるかは未確認）。同じ質問でも人によって答えや紹介先が変わりうるので、1回の検索結果で「出た・出ない」を判断しにくくなる
  - 2026年11月24日に、11月のコアアップデートが終わった（Google 検索ステータス ダッシュボードの公式の記録。開始から約14日。前の週に「未確認」としていた件。報道で確認、ダッシュボードは未読）。Search Console の数字を比べるのは、終わってから少なくとも1週間分のデータがたまってからにする（報道が伝える Google の案内）。同じ日に12月のコアアップデートの予告が出て、長い質問への関連の高い結果と、パーソナライズが有効なときの結果の改善が狙いと報道されている（Search Engine Journal、2026-11-28。予告の文言は未確認）
  - AIによる概要の中のリンクが下に動いたという報道もあるが、内容は確かめられず未確認
- 2026年11月30日〜12月6日：
  - 2026年12月1日の公式の発表（Search Central ブログ「search-generative-ai-insights」、https://developers.google.com/search/blog/2026/12/search-generative-ai-insights）：Search Console の「生成AIの掲載結果」に、クリック数と平均クリック率（CTR）が足された。これまでは表示回数だけだった。AIによる概要とAIモードはまとめて数え、分けては見られない。Discover の生成AIのレポートにも同じ2つが足された。あわせて、インサイトのレポートの「検索された言葉」の欄に「生成AIの機能」のカードができ、似た検索語をまとめたグループごとに表示回数と表示の割合（上位・伸びている・減っている）が見られる（世界の一部のサイトから順に）。YouTube・Instagram・TikTok・X の投稿もレポートの対象になり、関係するサイトとSNSをまとめて見る「プロパティ グループ」も順に始まる（公式ブログをこの作業環境で読んで確認）。レポートの1件ずつの検索語はまだ無く、クリックがいつからのデータかと、API で取り出せるかは書かれていない（未確認）。Search Console のヘルプ（https://support.google.com/webmasters/answer/16984139）も、クリック数・表示回数・CTR を載せる説明に変わっている
  - AIによる概要・AIモードの表示や引用の決まり、サイト側にしてほしいことについて、新しい公式の発表は見つからなかった
  - 12月のコアアップデートは、2026年12月6日の時点で始まったという公式の記録を見つけられなかった（未確認）
  - 報道：調査会社 Similarweb の推計では、2026年10月のAIモードの利用が前の年の同じ月より478%増え、AIモードに入る人の約56%が AIによる概要の中の入力欄から来ている（1月は25%）とされる（Search Engine Land、2026-12-02。調査会社の数字、公式の確認は無い）。Google 広告の完全一致・フレーズ一致のキーワードが AIモード・AIによる概要の広告の対象になったという報道もある（広告の話で、記事が紹介される条件は変わらない。未確認）
- 2026年12月7日〜13日（Search Central の更新記録と検索ステータス ダッシュボードを、この作業環境で読んで確認）：
  - 2026年12月2日：「AI features and your website」のページが、AI最適化ガイド（Optimizing your website for generative AI features on Google Search）にまとめられた。ガイドの要点：AIへの最適化は検索の体験への最適化で「SEOのまま」。読む人のための、ありふれていない（non-commodity）独自の内容を作る（例：実際の体験にもとづく一次の感想）。自分の知っていることをもとに自分で書く。クロールでき、インデックスされる技術の土台を整える。地域の会社や通販は Google ビジネスプロフィール・Merchant Center の情報も整える。やらなくてよいこと：AI用の新しいファイル・目印・Markdown（llms.txt は Google 検索では使わない）、AI専用の構造化データ（構造化データ自体は必須ではない）、記事を細かく区切ること、AI向けの特別な書き方、不自然な「言及」集め。リンク先になれるのは Search Console の生成AIの設定で「含める」になっているサイト。前の週までの公式の考え方と食い違いは無く、言い方がはっきりした（公式ページを読んで確認）
  - 2026年12月1日〜4日：「優先するソース（preferred sources）」の説明が「お気に入り（favorites）」という呼び名に変わった。ボタンの文言を選べる設定（data-label）が足された。まとめサイト・仕入れ先（aggregator・supplier）の表示とエコシステムの並び（カルーセル）が AIモード・AIによる概要にも出ると書き足された（2026年12月3日・4日、地域の限りあり）。どれも公式の記録だが、中小の製造業の記事が紹介される条件は変わらない
  - 2026年12月8日：「2026年12月のスパム アップデート」が始まり、約1日4時間で終わった（Google 検索ステータス ダッシュボードの公式の記録）。ダッシュボードには「2026年12月のコアアップデート」の項目が2026年11月24日付けで載っているが、お知らせ（Information）だけで、始まった日・終わった日は書かれていない（実際に始まったかは未確認）
  - 報道：AIモードで会社名の検索に、公式サイトとサイト内リンクの大きなカードを出す（2026年12月4日）、Search Console の API で生成AIのデータが取れるようになった（2026年12月9日）という記事があるが、Google の公式の記録では確かめられず未確認。API の説明ページにも生成AIのデータの記載は見つからなかった
- 2026年12月14日〜20日（検索ステータス ダッシュボードの各項目と Search Central の更新記録を、この作業環境で読んで確認）：
  - 2026年12月のコアアップデート：2026年11月24日に予告、2026年12月2日に始まり、2026年12月18日に終わった（ダッシュボードの公式の記録。前の週までの「始まったかは未確認」を解消）。予告の文言は「長く込み入った質問と、パーソナライズされた結果の順位の改善」。AIによる概要・AIモードの引用の決まりや、サイト側にしてほしいことの変更は書かれていない。Search Console の数字を比べるのは、終わってから少なくとも1週間分のデータがたまってからにする（11月と同じ扱い）
  - 2026年12月16日に「2027年1月のコアアップデート」が予告された（ダッシュボードの公式の記録。「システムが内容をどう評価するかの改善」が狙い、2027年1月に開始予定）。中身の説明は無く、何が変わるかは未確認。次の週次の確認で開始・終了を追う
  - 2026年12月11日：Search Central の更新記録は、掲示板・質問サイト向けの UGC の新しいデータの仕組みの条件の更新だけ（中小の製造業の記事には関係しない）
  - 報道：AIモード・AIによる概要の広告がブラジル・メキシコに広がった（2026年12月16日、Google の広告担当の X の投稿として報道。Google 広告のヘルプは未更新）。AIモードの有料プラン向けに新しいAI（Gemini Helium）が入り始めた（2026年12月18日とする報道。標準は Gemini 4 Hydrogen のまま）。Google アナリティクスに生成AIのページ別のレポートが足された（2026年12月10日とする報道）。どれも公式のページでは確かめられず未確認。広告とモデルの話で、記事が紹介される条件は変わらない
- 2026年12月21日〜27日（Search Central の更新記録と検索ステータス ダッシュボードを、この作業環境で読んで確認）：
  - 2026年12月10日に、Google の検索品質評価ガイドライン（評価者向けの手引き、https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf）が約15か月ぶりに改訂されていた（前の週までの確認で見落としていた件。PDFは未読、Search Engine Journal など複数の報道で確認）。新しく「古い内容のページ」の項ができ、古い内容を新しく見せるための偽の日付（中身を変えずに日付や年だけ書き換える）は「低い／最も低い」評価の例に入った。更新していないだけでは低くならず、書いた時点で質が高く、読む人が過去の情報だと分かれば高い評価もありうる。ほかに、大げさな商品の言い方（害は小さくても読む人を少し誤らせる）を「低い」とする項、いくつもの条件がまじった質問の項、AIが作った答えの中の事実の誤りは役に立たず信頼できないとする項が足された（報道）。Google は「小さな更新で、評価の考え方は変えていない」と説明しており、評価者の手引きは順位を直接決めるものではない。偽の日付をどう見分けるかも書かれていない
  - Search Central の更新記録は12月11日のあとに新しい項目が無く、検索ステータス ダッシュボードにも新しい項目は無かった。2027年1月のコアアップデートは予告（12月16日）のまま、まだ始まっていない
  - 報道：Google Cloud のブログが「AIの検索で出典をクリックする人はずっと少ない」「llms.txt・Markdown を用意するとよい」と書き、その後に記事を消した（Search Engine Roundtable、2026-12-21。Google 検索の公式の考え方（llms.txt は使わない）は変わっていない）。AIモードの答えに「あなたの場所について」の表示と地図が出る、AIによる概要にクーポンの番号が出る、AIモードが続けての質問か新しい質問かを見分ける仕組みを直す、という話もあるが、どれも観察や担当者の投稿で未確認。Gemini Helium は引き続き有料プランだけ（報道）

**OpenAI（ChatGPT の検索）**
- ChatGPT の検索に出るには、サイトが OAI-SearchBot（検索用のクローラー）を拒否していないこと。学習用の GPTBot とは別に設定できる。出る位置は保証されない。順位の付け方は公開されていない
- 2026年10月時点で、引用の仕方を変えたという公式の発表は見つからなかった。調査会社の集計（Ahrefs など、2026年3月と9月の比較）では、Reddit や Wikipedia の引用が減り、一次調査・公的機関・実際に試した記事の引用が増えたとされる。調査会社の数字で、公式の確認は無い（報道・未確認）
- 2026年11月1日の確認でも、ChatGPT の検索の引用の仕方を変えたという公式の発表は見つからなかった。Muck Rack の2026年10月の調査では、ChatGPT の引用に占める報道記事の割合が1月の28.1%から9月の22%に下がったとされる（調査会社の数字、公式の確認は無い）。2026年10月7日の画面の変更（答えにボタンや表が出る）は、引用の条件の話ではない（報道）
- 2026年11月2日に、OpenAI の担当者（消費者向け製品の責任者）が「ChatGPT で検索が使われる回数は、Google の検索の約2割（20%）」と話したと報道された（2026年11月4日ごろ各社が報道）。数えたのはウェブ検索が動いた質問だけで、Google 側の数え方は明かされていない。Google からの乗り換えの割合や市場の占有率ではない。調査会社 Ahrefs の2026年2月の推計は約12%（報道。OpenAI の公式ページは未読）。引用の仕方を変えたという公式の発表は、今週も見つからなかった
- 2026年11月10日の公式の発表（OpenAI「Introducing Businesses in ChatGPT」、試験提供＝ベータ）：会社が ChatGPT の中の自社の情報を「Business Hub」で登録（申請）し、直し、ChatGPT でどれだけ話題に出てサイトに来てもらえたかを見られるようになった。登録は無料と報道されている。確認は会社の代表電話・メール・サイトのドメインなどで行う（報道で方法に食い違いあり）。OpenAI は「登録してもしなくても、ChatGPT はこれまでどおり自分で紹介先を選ぶ」としている。会社の代わりに答える「Business Agent」は米国の通販・オンラインサービスだけ。日本の会社が登録できるかは未確認（公式ページはこの作業環境から開けず、報道で確認）
- 調査会社 Goodie の集計では、2026年10月31日ごろから ChatGPT の答えのうち引用先が1つも無いものが約1.5%から12.2%に増え、1つの答えの引用数も平均5.44から4.53に減ったとされる。ウェブ検索が動く回数が減ったためと見ているが、原因は分かっていない（調査会社の数字、公式の確認は無い）
- 2026年11月16日〜22日：ChatGPT の検索の引用の仕方を変えたという公式の発表は見つからなかった。2026年11月16日の公式の発表は、医療者向けの ChatGPT で医学の根拠を探して引用する仕組みの改善で、一般の検索や会社の紹介の話ではない（報道で確認）。調査会社 Searchable は、2026年10月中ごろから11月初めに ChatGPT のリンクに占める小さなサイトの割合が43.9%から48.4%に増えたとしている（調査会社の数字、公式の確認は無い。Search Engine Land の報道）
- 2026年11月23日〜29日：ChatGPT の検索の引用の仕方を変えたという公式の発表は見つからなかった。報道では、答えの上にウェブのリンクを5つ並べる画面の試験と、ChatGPT での引用を測る分析の道具を OpenAI が作っているという話が出ている（どちらも公式の確認なし、未確認）
- 2026年11月30日〜12月6日：ChatGPT の検索の引用の仕方を変えたという公式の発表は見つからなかった。報道では、買い物の手伝いの機能を英国・欧州などに広げた話（2026年12月2日）が出ているが、通販の話で、会社の記事が紹介される条件は変わらない。Business Hub の登録が米国の外の通販・オンラインサービスにも広がったという記事（2026年11月19日とする）もあるが、OpenAI の公式ページでは確かめられず未確認。日本の製造業が登録できるかも引き続き未確認
- 2026年12月7日〜13日：ChatGPT の検索の引用の仕方を変えたという公式の発表は見つからなかった。調査会社の集計（引用先の種類の移り変わり）の紹介記事はあるが、新しい公式の確認は無い（未確認）
- 2026年12月21日〜27日：ChatGPT の検索の引用の仕方を変えたという公式の発表は見つからなかった。公式のリリースノートの項目は、メール（12月15日）、Apple Watch のアプリ（12月17日）、音声の新版（12月18日）、会議の記録（12月22日）、音を作る機能（12月23日）で、検索・引用・会社の紹介の話ではない（リリースノートをこの作業環境で読んで確認）
- 2026年12月14日〜20日：ChatGPT の検索の引用の仕方を変えたという公式の発表は見つからなかった。公式のリリースノートの12月の項目は、病院・検査の予約探し（2026年12月9日、米国）、画像で作ったグッズの注文（12月10日、米国）、音声と画面共有（12月18日）で、会社の記事が紹介される条件の話ではない（リリースノートをこの作業環境で読んで確認）。「ChatGPT の検索は2026年8月に終わった」と書くまとめページもあるが、公式の記録とヘルプ（Searching the web with ChatGPT）は今も検索を案内しており、根拠の無い誤りとみる

**Perplexity・Claude**
- 2026年10月〜12月27日に、引用の条件が変わったという公式の発表は見つからなかった（未確認）。Perplexity の大きな資金調達の報道（2026年12月中ごろ）はあるが、引用の条件の話ではない。Perplexity が報道機関に収入を分ける仕組みの参加社が100社を超えたという紹介記事（2026年11月19日）があるが、報道機関向けの話で、会社の記事が紹介される条件は変わらない（公式ページは未読）

**このサービスへの意味**
- 小手先の技（専用ファイル、専用の目印、細切れの記事）より、その会社にしかない体験・数字・答えを、読む人に役立つ形で書くことが一番の近道。下の「材料」はこの考え方に沿っている
- ChatGPT で検索が使われる回数も増えている（OpenAI の担当者の話では、検索の回数が Google の約2割。人数や占有率ではない。報道）。Google だけでなく ChatGPT にも紹介されるよう、OAI-SearchBot を拒否しないことと、お客様がAIに聞く言葉そのままの質問に答える記事が、これまで以上に大事になる。9つの材料は変えない
- ChatGPT も、Google のビジネスプロフィールのように「会社の情報を会社自身が登録して直す」場所を作り始めた（2026年11月、試験提供）。登録しても紹介が約束されるわけではなく、紹介先はこれまでどおり ChatGPT が選ぶ。会社名・地域・お仕事の中身を、サイトでも記事でも同じ言葉ではっきり書いておく大切さは変わらない。日本で使えると確かめられたら、顧客に案内するかを考える（未確認）
- Google も ChatGPT も、引用先をはっきり見せる方向に動いている（Google は2026年10月にリンクを上に出すと発表）。「この会社にしかない体験」と「問い合わせできる次の一歩」が、紹介されたあとにクリックと売上につながる
- 顧客のサイトの設定（robots.txt で Googlebot や OAI-SearchBot を拒否していないか、ページがクロールできるか）は、最初に確かめる項目にする（2026-12-19 しおり通信の「AIが、あなたのホームページを読めるか確かめる」で、検索用ロボット5種・noindex・nosnippet・サイトの地図をお客様自身が調べられるようにした。docs/COMPETITOR_RESEARCH.md）。Google が2026年11月24日に公式に書いたとおり、AIによる概要・AIモードのリンク先になるには、Google に登録され、スニペットを出せ、Search Console の生成AIの設定で「含める」になっている必要がある。nosnippet・noindex が付いていないか、生成AIの設定を外していないかも確かめる項目に足す。Google-Extended を止めても AIによる概要からは消えないので、慌てて外させなくてよい
- Google は答えを出す前に、ほかの情報と食い違わないか（裏付け）を確かめ、答えを裏付けるページにリンクすると公式に説明した（2026年11月）。素材にある根拠と数字で正確に書くこと、自画自賛や根拠のない言い切りをしないこと（材料の「信頼」）が、そのまま紹介されやすさにつながる。9つの材料は変えない
- Google のAIの答えは、その人の最近の検索に合わせて変わるようになった（2026年11月、日本で使えるかは未確認）。「AIに聞いたら出た・出ない」は人によって違いうるので、効果は1回の検索結果ではなく、Search Console の「生成AIの掲載結果」の表示回数の推移で見る
- Search Console の「生成AIの掲載結果」で、AIによる概要・AIモードからのクリック数とクリック率も見られるようになった（2026年12月1日、公式）。「AIに紹介されたか（表示回数）」だけでなく「紹介されて読みに来てもらえたか（クリック）」まで数字で確かめられる。紹介されてもクリックされなければ売上にならないので、「この会社にしかない体験」と「次の一歩」を書く大切さが数字でも見えるようになった。似た検索語のグループで、どんな相談のときにAIに出ているかも分かる（順に提供）。9つの材料は変えない。Search Console をつないだ顧客の画面で、AIからのクリックも見せられるかは、API で取れるかを確かめてから考える（未確認）
- Google の新しいAI最適化ガイド（2026年12月2日、公式）は「ありふれていない独自の内容を、読む人のために、自分の知っていることから書く」をいちばん前に置いた。社長から聞いた体験・数字・答えで書くこのサービスのやり方そのもので、9つの材料と質問は変えない。AIが一般論だけで書いた記事（どの会社にも当てはまる内容）は、Google の言う「ありふれた内容」になりやすいので、点検で引き続き止める
- Google の評価者向けの手引き（2026年12月10日改訂）は、中身を変えずに日付だけ新しくすることと、大げさな言い方を「低い」評価の例にした。このサービスは記事の日付を書き換えて新しく見せることをしない。記事を見直すときは、日付だけでなく中身（数字・事例・答え）を新しくする。大げさに言わない（材料の「信頼」）とも合う。9つの材料と質問は変えない
- AIの検索に出るには、その会社の検索用ロボットにサイトを読ませる必要がある。ChatGPT の検索は OAI-SearchBot（GPTBot は学習用で、止めても検索には関わらない）、Claude の検索は Claude-SearchBot（ClaudeBot は学習用）、Google のAIによる概要・AIモードは Googlebot（Google-Extended は検索に関わらない）。出典：developers.openai.com/api/docs/bots、support.claude.com/en/articles/8896518（2026-12-19 確認）

## AIに紹介される記事の材料

その会社の記事が紹介され、読んだお客様に選ばれるための材料を9つにまとめた（2026-11-03 に「気持ちと想い」を足した）。画面では、質問ごとに「どの材料のために聞いているか」を伝える（src/lib/aio.ts の AIO_POINTS）。

| 材料 | 中身 | 聞いている質問 |
|---|---|---|
| 体験（一次情報） | その会社にしかない実際の相談、対応、結果。一般論はAIに紹介されにくい | ヒアリング「選ばれる理由」、記事「どんな相談があったか」 |
| 具体的な数字 | 価格、期間、件数、年数。AIが答えに引用しやすい | 記事「結果はどうだったか」、深掘りの質問 |
| 誰が・どこで | 会社名、地域、資格、事業の中身。AIが「この地域ならこの会社」と結び付けやすい | ヒアリング「お仕事」「地域」 |
| 質問と答え | お客様がAIに聞く質問は、ふだん会社が聞かれている質問と同じ。そのまま答える | ヒアリング「お客様」「よく聞かれる質問」、記事「どう答えたか」 |
| 比べる材料 | 選び方、違い、頼み先ごとの特徴。迷っている人の質問に使われる | ヒアリング「比べられる会社」 |
| プロの知見 | 注意点、よくある誤解。専門家だから書ける信頼の材料 | 記事「よくある誤解」 |
| 気持ちと想い | お客様の困りごとの気持ち、喜んでくれた言葉、作り手が大切にしたこと。読んだ人の心が動き「この人に頼みたい」につながる。経験にもとづく一次情報でもある | 記事「お客様が喜んでくれた言葉や、この仕事で大切にしたこと」、ヒアリングの深掘り |
| 次の一歩 | 読んだ人がすぐ問い合わせできる出口。売上につながる | ヒアリング「売りたいサービス」、記事「次に何をしてほしいか」 |
| 信頼 | 大げさな言葉や根拠のない言い切りをしない。正確さが紹介される近道 | ヒアリング「使ってほしくない言葉」 |

記事の組み立て（柱の記事と周りの記事＝ピラーとクラスター）も、「この会社はこのテーマにくわしい」と伝えるためのAIOの工夫の1つ。これだけにこだわらない。

## 作るときの約束

- 質問を増やすときは、どの材料のためかを決めてから足す。理由を言えない質問は足さない
- 顧客には「AIOのためにくわしく聞いている。AI時代に売上を上げるため」を、明るく、励ましながら伝える。答えるたびに、集まった材料を見せる
- 材料が無いのに、数字や実績をAIに作らせない（作り話はAIOにも信頼にも逆効果）
- 点検役（Claude）は、この9つの材料が記事に入っているかを見る。足りなければ、顧客に追加で聞く質問を返す（T5-4）
- 効果は、第2段階から Search Console の表示回数と検索語で確かめる。Google のAIの機能での表示回数は、Search Console の「生成AIの掲載結果」で見られるようになった（2026年8月31日から全サイト）。2026年12月1日からクリック数とクリック率も見られ、似た検索語のグループごとの表示回数も順に見られるようになった（1件ずつの検索語は無い。API で取り出せるかは未確認）。ChatGPT での紹介回数は、OpenAI の Business Hub（試験提供、日本で使えるかは未確認）で見られるとされる。それ以外のAIでの紹介回数を直接測る方法は未確認

## 更新の決まり

- 毎週月曜に、AI検索（Google、ChatGPT、Perplexity、Claude など）の公式の発表と信頼できる報道を確かめ、変わったことをこのファイルに書き足して PR を作る（定期の作業として設定済み）
- 海外（英語）の公式発表・報道に加えて、国内のAIOの実績や事例（信頼できる報道・調査）も読む。事例から分かった書き方は、出典つきで知識表に足す（2026-11-02 田村さん。待ち画面のコラム「コタムのこだわり」で、お客様にもそう伝えている）
- 書き足すときは、日付・出典・「公式か報道か」を必ず書く。確かめられないことは「未確認」と書く
- 同じPRで、スキル aio-chishiki の正本（docs/skills/aio-chishiki/ の知識の一覧・突き合わせ表・SKILL.md）も直す。作業の判断が変わるものだけ SKILL.md に入れ、変えたら田村さんのアカウントのスキルにも保存してもらう（2026-12-29 田村さん「AIOの知識収集もここでアップデートしていくんだから終わりじゃない」）
- 同じPRで、AIOの知識表（src/lib/aioNews.ts の AIO_NEWS）にも1件ずつ足し、AIO_NEWS_UPDATED をこのファイルの「最終更新」と同じ日にする（そろっていないとテストが落ちる）。知識表は、顧客の画面の「しおりのAIOニュース」と、質問の「なぜ聞くの？」の最新情報、書き手（GPT）と点検役（Claude）への指示に使われる
  - title と forClient は、顧客（中小企業の社長や担当者）に向けたやさしい言葉で書く。関係する材料があれば point と soWeAsk（「だから〇〇を聞いています」）を書く
  - forWriter・forReviewer（AIへの指示）は、公式の発表で、正式に始まったものだけに書く。試験中の機能と、報道・調査だけのものには書かない（テストで確かめる）。素材にない事実を作らせる指示は書かない
  - 古くなって当てはまらなくなった項目は消す。表は新しい順
  - 毎週の定期作業もこの手順に従う（知識表を直すのはコードの変更だが、この作業の一部として行ってよい）。PRを作る前に `npm run lint`・`npm run typecheck`・`npm test` を通す
- 材料や質問の考え方が変わる場合は、docs/DECISIONS.md に理由を書き、src/lib/aio.ts の AIO_POINTS と質問も合わせて直す
- 対策会社の宣伝記事だけを根拠にしない

## 更新履歴

| 日付 | 変えたこと | 出典 |
|---|---|---|
| 2026-10-23 | 初版。なぜAIOか、8つの材料、作るときの約束 | 田村さんの意図、下の参考 |
| 2026-10-23 | Google の公式の考え方（2026年5月の案内、やらなくてよいこと）と ChatGPT の検索の条件を追加。更新の決まりを追加 | 下の参考（検索結果と報道。公式ページは未読） |
| 2026-10-25 | Google の2026年10月15日のリンク表示の変更、Search Console の生成AIのレポート（2026年6月）、AIを使わせない設定の範囲を追加。ChatGPT・Perplexity・Claude は公式の変化なし（調査会社の集計は未確認として記載）。8つの材料は変えない | 公式：Google Keyword ブログ、Search Central ブログ。報道：9to5Google、PPC Land、Tech Times、MarketingProfs（下の参考） |
| 2026-11-03 | 材料に「気持ちと想い」を足して9つに。記事は人の心を動かし、かつAIOがなされていることを定義に書いた | 田村さんの判断 |
| 2026-11-03 | 一番上に「このサービスの定義」（AIに選ばれ、お客様に選ばれる。いちばん大切なのはお客様に選ばれること）を追加。8つの材料に「お客様に選ばれる理由」を足した。材料そのものは変えない | 田村さんの判断 |
| 2026-11-07 | 「強みの帳面」を追加（会社ごとの指示を、記事・点検・チェック・提案のAIに毎回渡す） | 田村さんの判断 |
| 2026-11-07 | 「選ばれる決め手」を追加（CVRの考え方、4つの順番、事例の6つの要素）。書き手・点検役・AIOのチェック（13項目）・深掘り・キーワードの提案・書く記事リストに反映。9つの材料は変えない | 田村さんの参考資料（株式会社ルーシーの資料と事例ページ。対策会社の自社の発表） |
| 2026-11-01 | 「更新の決まり」に、AIOの知識表（src/lib/aioNews.ts）を同じPRで直す手順を追加。中身（AI検索の情報）は変えない | 田村さんの判断（最新情報を顧客に伝え、AIへの指示にも定期的に組み込む） |
| 2026-11-01 | 週次の確認。Google・ChatGPT・Perplexity・Claude とも、記事が紹介される条件についての公式の変化なし。報道（AIモードの広告と買い物の表示の試験、ChatGPT の引用先の調査）を「公式の確認なし」として追記。8つの材料と知識表の項目は変えない（日付だけそろえる）。公式ページはこの作業環境から開けず、検索結果と報道で確認 | 報道：Search Engine Land、Muck Rack、TechCrunch（下の参考） |
| 2026-11-08 | 週次の確認。Google・ChatGPT・Perplexity・Claude とも、記事が紹介される条件についての公式の変化なし。報道（OpenAI の担当者の「ChatGPT の検索は Google の約2割」、Google のAIモードのボタンを消す試験、ブランド名の検索でAIによる概要が右側に出る話）を「公式の確認なし」として追記。知識表に ChatGPT の検索の件を1件（報道、AIへの指示なし）足した。9つの材料と質問は変えない。Google の公式ページと Search Engine Roundtable はこの作業環境から開けず、検索結果と報道で確認 | 報道：Search Engine Roundtable、Gizmodo、PCQuest、Siècle Digital（下の参考） |
| 2026-11-15 | 週次の確認。OpenAI が会社の情報を登録・管理できる「Businesses in ChatGPT／Business Hub」を試験提供で始めた（2026-11-10、公式。日本で使えるかは未確認）ことを追記し、知識表に1件（公式だが試験提供なので、AIへの指示なし）足した。Google の2026年11月のコアアップデート開始（2026-11-10）と、ChatGPT の引用が減ったという調査会社の集計を追記。AIによる概要・AIモード・Perplexity・Claude の引用の決まりは公式の変化なし。9つの材料と質問は変えない。OpenAI・Search Engine Journal・Search Engine Roundtable の公式ページや記事はこの作業環境から開けず、検索結果と報道で確認 | 公式：OpenAI「Introducing Businesses in ChatGPT」、Google 検索ステータス ダッシュボード。報道：Technology.org、Hashout、PPC Land、Search Engine Journal、Goodie（下の参考） |
| 2026-11-22 | 週次の確認。Google が検索のAIを Gemini 4 Hydrogen に替えた（2026-11-12、公式。AIモードの標準になり、より幅広いサイトを出すことを目指す）ことを、前の週の「未確認」から公式に直して追記し、知識表に1件（公式だが、引用の決まりやサイト側にしてほしいことの変更は無く、公式ページも一部しか読めていないので、AIへの指示なし）足した。2026年11月のコアアップデートは終わりの公式の記録を確かめられず未確認。ChatGPT・Perplexity・Claude は引用の条件の公式の変化なし（調査会社の集計と報道を未確認として追記）。9つの材料と質問は変えない。blog.google と Search Engine Journal はこの作業環境から開けず、検索結果と報道で確認 | 公式：Google 公式ブログ（Gemini 4 Hydrogen の Search の発表）。報道：PPC Land、Android Authority、Search Engine Land、Keywords Everywhere、CO/AI（下の参考） |
| 2026-11-29 | 週次の確認。Google が2026年11月24日に、AIによる概要・AIモードの出典の選び方と確かめ方、生成AIの設定（Search Console の設定・Google-Extended・nosnippet など）の公式の説明ページを足したことを追記し、知識表に1件（公式。ページは未読で報道で確認したため、AIへの指示はなし）足した。2026年11月23日のAIの答えのパーソナライズ（国・言語は未確認）、11月のコアアップデートの完了（11-24、前の週の未確認を解消）と12月のコアアップデートの予告（報道）、ChatGPT のリンクの試験（未確認）を追記。Perplexity・Claude は公式の変化なし。9つの材料と質問は変えない。Google の公式ページ・ダッシュボード・TechCrunch・PPC Land はこの作業環境から開けず、検索結果と報道で確認 | 公式：Google Search Central（Attribution and factuality in Search generative AI features、Control how your content is used for generative AI at Google、更新記録）、Google 検索ステータス ダッシュボード。報道：TechCrunch、Search Engine Journal、Search Engine Land、Datafloq（下の参考） |
| 2026-12-06 | 週次の確認。Google が Search Console の「生成AIの掲載結果」にクリック数とクリック率を足し、似た検索語のグループの表示回数も順に見られるようにした（2026-12-01、公式ブログを読んで確認）ことを追記し、効果の確かめ方と知識表に1件（公式。測り方の話で書き方は変わらないため、AIへの指示はなし）足した。AIモードの利用増の調査会社の推計を報道として追記。ChatGPT・Perplexity・Claude の引用の決まり、AIによる概要・AIモードの引用の決まりは公式の変化なし。12月のコアアップデートは未開始（未確認）。9つの材料と質問は変えない | 公式：https://developers.google.com/search/blog/2026/12/search-generative-ai-insights 、https://support.google.com/webmasters/answer/16984139 ／報道：https://searchengineland.com/google-ai-mode-usage-jumps-ai-overviews-503539 、https://www.thekeyword.co/news/search-console-ai-overviews-clicks |
| 2026-12-13 | 週次の確認。Google の「AI features and your website」が「AI最適化ガイド」にまとめられた（2026-12-02、公式ページを読んで確認。要点は「SEOのまま、ありふれていない独自の内容を人のために書く」、やらなくてよいことは前と同じ）ことを追記し、知識表の Google の項目をこのガイドに差し替えた（公式で正式に始まったものなので、書き手・点検役への指示も「ありふれた一般論にしない」に更新）。「優先するソース」が「お気に入り」に呼び名変更、まとめサイト・仕入れ先の表示が AIモードにも、12月のスパム アップデート（12-08、約1日）を公式の記録として追記。12月のコアアップデートの開始、AIモードの会社名カード、Search Console API の生成AIデータは未確認。ChatGPT・Perplexity・Claude は公式の変化なし。9つの材料と質問は変えない | 公式：https://developers.google.com/search/docs/fundamentals/ai-optimization-guide 、https://developers.google.com/search/updates 、https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history ／報道：https://grixhub.com/google-ai-optimization-guide-december-2026-updates/ 、https://www.newsbreak.com/news/5061260817128-google-adds-ai-overviews-and-ai-mode-data-to-the-search-console-api |
| 2026-12-15 | 「検索上位でも選ばれない理由」を追加（ゼロクリック・AIによる概要とクリック・AIで候補を絞る買い方・AIは大手を挙げやすい・差別化とニッチ・指標の切り分け）。知識表に報道・調査として3件（AIへの指示なし）足した。9つの材料と質問は変えない | 田村さんの参考資料（月刊コタムレポート2026年12月号）と、その出典（Pew Research Center、SparkToro、株式会社Itera、Vaer AI、BrightLocal、中小企業白書。Itera と Vaer AI はページを開いて数値を確認） |
| 2026-12-20 | 週次の確認。Google の2026年12月のコアアップデートが12月2日に始まり12月18日に終わった（公式の記録。狙いは長く込み入った質問とパーソナライズされた結果。前の週の未確認を解消）ことと、2027年1月のコアアップデートの予告（12月16日、内容の評価の改善）を追記し、知識表に1件（公式。順位の見直しでサイト側にしてほしいことの変更は無いため、AIへの指示なし）足した。AIモードの広告の国の拡大・有料プランの新しいAI・Google アナリティクスの生成AIのレポートは報道だけで未確認。ChatGPT・Perplexity・Claude は引用の決まりの公式の変化なし。9つの材料と質問は変えない | 公式：https://status.search.google.com/incidents/AXrqxXXdtSjj3672ux7X 、https://status.search.google.com/incidents/fU879N8NogSGvAqh2dqp 、https://developers.google.com/search/updates 、https://help.openai.com/en/articles/6825453-chatgpt-release-notes ／報道：https://www.clicky.co.uk/blog/google-december-core-update-ai-click-data 、https://keywordseverywhere.com/news/google-ai-mode/ |
| 2026-12-28 | 週次の確認。Google の検索品質評価ガイドライン（評価者向けの手引き）の2026年12月10日の改訂（偽の日付・古い内容・大げさな言い方を「低い」評価の例に。Google は「評価の考え方は変えていない」）を、前の週までの見落としとして追記し、知識表に1件（公式の文書だがPDFは未読で、順位を直接決めるものでもないため、AIへの指示なし）足した。Search Central の更新記録・検索ステータス ダッシュボードに12月11日より後の新しい項目は無く、2027年1月のコアアップデートは未開始。Google Cloud ブログの記事の取り下げ、AIモードの場所の表示などは報道・観察だけで未確認。ChatGPT・Perplexity・Claude は引用の決まりの公式の変化なし。9つの材料と質問は変えない | 公式：https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf 、https://developers.google.com/search/updates 、https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history 、https://help.openai.com/en/articles/6825453-chatgpt-release-notes ／報道：https://www.searchenginejournal.com/googles-quality-rater-guidelines-update-is-not-minor-as-claimed-4-changes-compared/601673/ 、https://www.useryze.com/news/google-search-quality-rater-guidelines-december-2026-fake-dates-outdated-content 、https://www.seroundtable.com/recap-12-21-2026-42807.html |

## 参考

- 検索品質評価ガイドラインの2026年12月10日の改訂（公式の文書、PDFは未読）：https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf 。報道：https://www.searchenginejournal.com/googles-quality-rater-guidelines-update-is-not-minor-as-claimed-4-changes-compared/601673/ 、https://www.useryze.com/news/google-search-quality-rater-guidelines-december-2026-fake-dates-outdated-content
- 12月21日ごろの動きのまとめ（Google Cloud ブログの取り下げ、AIモードの場所の表示など。報道・未確認）：https://www.seroundtable.com/recap-12-21-2026-42807.html
- 2026年12月のコアアップデート（公式の記録、2026-11-24予告・12-02開始・12-18完了）：https://status.search.google.com/incidents/AXrqxXXdtSjj3672ux7X 。2027年1月のコアアップデートの予告（2026-12-16）：https://status.search.google.com/incidents/fU879N8NogSGvAqh2dqp 。報道：https://www.clicky.co.uk/blog/google-december-core-update-ai-click-data
- 12月中ごろの AIモードの細かな動き（広告の国の拡大・Gemini Helium・アナリティクスのレポート。報道のまとめ、未確認）：https://keywordseverywhere.com/news/google-ai-mode/
- ChatGPT のリリースノート（公式）：https://help.openai.com/en/articles/6825453-chatgpt-release-notes
- 月刊コタムレポート2026年12月号の出典：Pew Research Center https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/ 、SparkToro https://sparktoro.com/blog/in-2026-less-than-one-third-of-google-searches-still-send-a-click/ 、株式会社Itera https://itera.co.jp/news/shopping-ai-survey 、Vaer AI https://vaer.ai/insights/ai-retailer-bias-study/ 、BrightLocal https://www.brightlocal.com/research/consumer-search-behavior-channels/ ・https://www.brightlocal.com/research/consumer-search-behavior-decisions/ 、2025年版中小企業白書 https://www.chusho.meti.go.jp/pamflet/hakusyo/2025/chusho/b2_1_1.html 、小規模企業白書 https://www.chusho.meti.go.jp/pamflet/hakusyo/2025/shokibo/b2_1_1.html 、Semrush https://www.semrush.com/blog/chatgpt-topical-focus-study/
- Google の AI最適化ガイド（公式、2026-12-02にまとめ直し）：https://developers.google.com/search/docs/fundamentals/ai-optimization-guide 。更新記録（12月の項目）：https://developers.google.com/search/updates 。12月のスパム アップデート：https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history
- 12月の動きのまとめ（報道・未確認を含む）：https://grixhub.com/google-ai-optimization-guide-december-2026-updates/ 、https://blog.rudrakasturi.com/google-aggregator-supplier-features-ai-overviews-ai-mode-december-2026/
- Search Console の生成AIのレポートにクリック数・CTR・検索語のグループ（公式、2026-12-01）：https://developers.google.com/search/blog/2026/12/search-generative-ai-insights
- Google の生成AIの設定と出典の説明（公式、2026-11-24）：https://developers.google.com/search/docs/fundamentals/gen-ai-controls 、更新記録 https://developers.google.com/search/updates 、Search Console ヘルプ https://support.google.com/webmasters/answer/16908024 。報道：https://datafloq.com/google-finally-explains-how-ai-overviews-pick-their-links-but-not-where-it-puts-them/
- AIによる概要・AIモードのパーソナライズ（Google の発表、2026-11-23。報道）：https://techcrunch.com/2026/11/23/google-searchs-ai-mode-can-now-tap-into-drive-and-wallet-for-more-personalized-responses/ 、https://www.searchenginejournal.com/googles-expansion-of-personal-intelligence-will-change-seo/598724/
- 11月のコアアップデートの完了（2026-11-24）と12月の予告（報道）：https://searchengineland.com/google-november-2026-core-update-rollout-is-now-complete-502268 、https://www.searchenginejournal.com/google-november-2026-core-update-complete/598751/ 、https://www.searchenginejournal.com/seo-pulse-core-updates-ranking-feedback-google-agent-wordpress/599171/
- ChatGPT のリンクの試験・引用を測る道具の報道（2026-11、未確認）：https://www.vested.marketing/blog/ai-search-updates-november-2026

- Businesses in ChatGPT・Business Hub（公式、2026-11-10）：https://openai.com/index/introducing-businesses-chatgpt/ 。報道：https://www.technology.org/2026/11/11/openai-businesses-in-chatgpt-business-hub-agents-beta/ 、https://hashout.jp/?p=14172 、https://www.digitaltoday.co.kr/jp/view/123966/openai-launches-business-hub-beta-for-managing-company-information-in-chatgpt
- 2026年11月のコアアップデート（公式の記録：Google 検索ステータス ダッシュボード https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history 。報道、2026-11-10〜11）：https://www.searchenginejournal.com/google-november-2026-core-update/596614 、https://ppc.land/googles-core-update-shifts-rankings-for-up-to-2-weeks-before-black-friday/ 、https://www.seroundtable.com/google-november-2026-core-update-42504.html
- 検索のAIを Gemini 4 Hydrogen に替えた発表（公式、2026-11-12）：https://blog.google/products-and-platforms/products/search/gemini-4-hydrogen-search-upgrade/ 。報道：https://ppc.land/google-search-gains-gemini-4-hydrogen-for-all-users-not-just-subscribers/ 、https://www.androidauthority.com/gemini-4-hydrogen-on-google-search-3734653/ 、https://www.searchenginejournal.com/google-gemini-4-hydrogen-default-ai-mode/597096/
- ChatGPT の引用が減った・小さなサイトのリンクが増えたという調査の報道（2026-11）：https://searchengineland.com/chatgpt-citation-drops-unannounced-google-core-updates-501912
- 2026年11月のコアアップデートの進み具合（報道のまとめ、2026-11-11時点で終わりの記録なし）：https://keywordseverywhere.com/news/google-algorithm-updates/november-2026-core-update/ 。AIモード・AIによる概要の細かな変更の報道のまとめ：https://keywordseverywhere.com/news/google-ai-mode/
- Perplexity の報道機関向けの仕組みが100社超という紹介（2026-11-19）：https://getcoai.com/news/perplexity-expands-publisher-program-to-100-media-partners-with-revenue-sharing
- ChatGPT の引用が減ったという調査（Goodie、2026-11）：https://higoodie.com/blog/chatgpt-zero-citations-study/
- ChatGPT の検索は Google の約2割、という OpenAI の担当者の話（報道、2026-11-04ごろ）：https://gizmodo.com/chatgpt-claims-to-have-achieved-20-of-googles-search-volume-2000834464 、https://www.seroundtable.com/chatgpt-20-percent-google-42451.html 、https://siecledigital.fr/2026/11/04/chatgpt-represente-desormais-20-du-volume-de-recherches-de-google-selon-openai/
- 検索窓からAIモードのボタンを消す試験（報道、2026-11初め）：https://www.seroundtable.com/google-removing-ai-mode-42436.html 、https://www.pcquest.com/news/google-tests-removing-ai-mode-button-search-bar-12782808
- ブランド名の検索でAIによる概要が右側に出る話（報道のまとめ、2026-11-03・11-06）：https://www.seroundtable.com/recap-11-03-2026-42442.html 、https://www.seroundtable.com/video-11-06-2026-42469.html
- AIモードの買い物の表示の試験と広告の拡大（報道、2026-10末）：https://searchengineland.com/google-ai-mode-tests-clearer-labels-for-sponsored-and-organic-shopping-results-499647
- ChatGPT の引用先の調査（Muck Rack、2026-10）：https://muckrack.com/blog/what-is-ai-reading-october-2026
- ChatGPT の新しい画面（報道、2026-10-07）：https://techcrunch.com/2026/10/07/chatgpt-is-getting-a-lot-more-visual-with-the-launch-of-a-new-interface/
- Google「More ways to connect with the web from Search」（公式、2026-10-15）：https://blog.google/products-and-platforms/products/search/updates-ai-mode-overviews-explore-web/
- 同じ発表の報道：https://9to5google.com/2026/10/15/google-ai-mode-overviews-links/ 、https://ppc.land/google-pushes-links-higher-in-ai-answers-as-preferred-sources-use-rises-7x/
- Search Console の生成AIのレポート（公式、2026-06-03）：https://developers.google.com/search/blog/2026/06/gen-ai-performance-reports
- Search Console の生成AIのレポートとAIを使わせない設定が世界に広がった報道（2026-08-31）：https://www.searchenginejournal.com/google-search-console-ai-reports-rolled-out-worldwide/587836/
- AIを使わせない設定の報道（2026-06）：https://www.techtimes.com/articles/317979/20260608/google-ai-overviews-opt-out-hits-search-console-gemini-excluded-publishers-weigh-trade-offs.htm 、https://digiday.com/media/googles-ai-opt-out-leaves-publishers-with-a-choice-they-cant-safely-use/
- ChatGPT の引用先の変化（調査会社の集計の紹介）：https://www.marketingprofs.com/opinions/2026/56192/ai-update-october-16-2026-ai-news-and-views-from-the-past-week
- 2026年6月の Google の案内の報道：https://www.digitalinformationworld.com/2026/06/google-says-ai-overviews-has-over-25.html
- Google「AI features and your website」（2026-12-02からAI最適化ガイドへ転送）：https://developers.google.com/search/docs/appearance/ai-features
- 2026年5月の Google の案内の報道：https://www.searchenginejournal.com/googles-new-ai-search-guide-calls-aeo-and-geo-still-seo/575026/ 、https://www.practicalecommerce.com/google-says-ai-optimization-is-just-seo
- ChatGPT の検索とクローラーの解説（宣伝を含む）：https://www.anagram.ai/blog/gptbot-explained-how-chatgpt-crawls-sees-and-cites-your-site-in-2026
- 中小企業向けの一次情報の考え方（対策会社の記事。効果の検証は無い）：https://yoshikazunomori.com/?p=9848
