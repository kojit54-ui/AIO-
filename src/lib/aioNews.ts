// AIOの知識表：AI検索の最新情報を1件ずつ持つ。docs/AIO.md と同時に直す（docs/AIO.md「更新の決まり」）。
// 1つの表から、顧客の画面（しおりのAIOニュース）と、AIへの指示（書き手・点検役）の両方に使う。

import type { AioPoint } from "@/types/domain";

/** 公式＝提供元（Google・OpenAI など）が自分で発表したもの。報道＝報道や調査会社の集計で、公式の確認が無いもの */
export type AioNewsSource = "official" | "report";

export interface AioNewsItem {
  id: string;
  /** 発表・報道の日（YYYY-MM-DD） */
  date: string;
  source: AioNewsSource;
  /** 出典の名前（例：Google 公式ブログ） */
  sourceName: string;
  url: string;
  /** しおりが話す見出し。やさしい言葉で */
  title: string;
  /** 顧客に伝えるひとこと。何が変わったか */
  forClient: string;
  /** 関係するAIOの材料。質問の「なぜ聞くの？」の下に出る */
  point?: AioPoint;
  /** 「だから、〇〇を聞いています」の〇〇の部分。point と一緒に書く */
  soWeAsk?: string;
  /** 書き手（GPT）への指示に足す1文。公式で、正式に始まったものだけに書く（試験中・報道は書かない） */
  forWriter?: string;
  /** 点検役（Claude）が確かめる1文。forWriter と同じ条件 */
  forReviewer?: string;
}

/** 知識表を最後に見直した日。docs/AIO.md の「最終更新」と同じ日にする（テストで確かめる） */
export const AIO_NEWS_UPDATED = "2026-12-28";

/** 新しい順に並べる */
export const AIO_NEWS: AioNewsItem[] = [
  {
    id: "2026-12-18-google-december-core-update",
    date: "2026-12-18",
    source: "official",
    sourceName: "Google 検索ステータス ダッシュボード",
    url: "https://status.search.google.com/incidents/AXrqxXXdtSjj3672ux7X",
    title: "Googleの12月の大きな見直しが終わりました",
    forClient:
      "Google の検索の順位の大きな見直し（12月のコアアップデート）が、12月18日に終わりました。長く込み入った質問への答えを良くするのが狙いです。お客様は「この材料で、この数量だと、どこに頼めばいい？」のように、くわしく相談するようになっています。そうした実際の相談に、自社の言葉で答えている記事が大切です。順位が動いたときは、終わってから1週間ほど待って数字を比べましょう。1月にも次の見直しが予告されています。",
    point: "qa",
    soWeAsk: "お客様から実際によく聞かれる、くわしい相談",
  },
  {
    id: "2026-12-10-google-rater-guidelines-dates",
    date: "2026-12-10",
    source: "official",
    sourceName: "Google 検索品質評価ガイドライン",
    url: "https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf",
    title: "Googleは「日付だけ新しくした記事」を低く見ます",
    forClient:
      "Google が、検索の質を確かめる人のための手引きを新しくしました（2026年12月）。中身はそのままで日付や年だけを書き換えて新しく見せるページや、少し大げさな言い方のページは、評価が低い例に入りました。古い記事でも、書いた時点で役に立ち、いつの情報か分かれば低くはなりません。記事を見直すときは、日付ではなく、いまの数字や新しい事例に書き直すことが大切です。",
    point: "trust",
    soWeAsk: "いまの正しい数字や、最近の事例",
  },
  {
    id: "2026-12-02-google-ai-optimization-guide",
    date: "2026-12-02",
    source: "official",
    sourceName: "Google 検索セントラル（AI最適化ガイド）",
    url: "https://developers.google.com/search/docs/fundamentals/ai-optimization-guide",
    title: "Googleは「AI向けの特別な技より、ほかでは読めない内容が大事」",
    forClient:
      "Google は、AIの答えに出るための案内を1つのガイドにまとめ直しました（2026年12月）。AI向けの特別なファイルや、記事を細かく区切る書き方は要らず、大事なのは「ありふれていない、その会社ならではの内容を、読む人のために書くこと」だとしています。",
    point: "experience",
    soWeAsk: "ほかの会社には書けない、実際の体験",
    forWriter:
      "AI向けの小手先の工夫（記事を不自然に細かく区切る、キーワードを詰め込む、AI専用の書き方）はしない。どの会社にも当てはまる一般論で埋めず、素材にあるその会社ならではの体験と答えを、読む人に役立つ形で書く。",
    forReviewer:
      "AI向けの小手先の工夫（不自然な細切れ、キーワードの詰め込み）になっていないか。どの会社にも当てはまる一般論ばかりでなく、その会社にしかない内容が中心になっているか。",
  },
  {
    id: "2026-12-01-search-console-ai-clicks",
    date: "2026-12-01",
    source: "official",
    sourceName: "Google 公式ブログ（Search Central）",
    url: "https://developers.google.com/search/blog/2026/12/search-generative-ai-insights",
    title: "GoogleのAIから、何人が読みに来たか分かるようになりました",
    forClient:
      "Google の Search Console で、AIによる概要とAIモードに自社のページが出た回数に加えて、そこからクリックして読みに来てくれた回数も見られるようになりました。AIに紹介されても、読みに来てもらえなければお問い合わせにはつながりません。読んだ人が「ここに頼みたい」と思える体験と、すぐ相談できる次の一歩を書いておくことが、これまで以上に大切です。",
    point: "action",
    soWeAsk: "読んだ人に、次に何をしてほしいか",
  },
  {
    id: "2026-11-24-google-attribution-docs",
    date: "2026-11-24",
    source: "official",
    sourceName: "Google 公式の説明ページ（Search Central）",
    url: "https://developers.google.com/search/docs/fundamentals/gen-ai-controls",
    title: "GoogleのAIが、紹介するページをどう選ぶかを説明しました",
    forClient:
      "Google が、AIによる概要とAIモードで紹介するページの選び方を、公式に説明しました。AIは答えを出す前に、ほかの情報と食い違わないかを確かめ、答えを裏付けるページにリンクします。大げさな言葉より、確かめられる数字や事実を正直に書くことが、紹介への近道です。あわせて、サイトがGoogleに登録されていて、AIに使わせない設定にしていないことも大切です。",
    point: "trust",
    soWeAsk: "確かめられる数字や事実（大げさに言わないこと）",
  },
  {
    id: "2026-11-12-google-gemini-4-hydrogen",
    date: "2026-11-12",
    source: "official",
    sourceName: "Google 公式ブログ",
    url: "https://blog.google/products-and-platforms/products/search/gemini-4-hydrogen-search-upgrade/",
    title: "GoogleのAIモードが、新しいAIに切り替わりました",
    forClient:
      "Google が、検索のAI（AIモードと、AIによる概要の一部）を新しいものに切り替えたと発表しました。いくつもの条件がまじった質問や、打ち間違いのある質問も読み取りやすくなり、より幅広いサイトを紹介することを目指すそうです。「〇〇県で、小ロットの金属加工を急ぎで頼める会社は？」のような、お客様の具体的な聞き方に、そのまま答えている記事が、これまで以上に大切になります。",
    point: "qa",
    soWeAsk: "お客様が実際にどんな言葉で相談してくるか",
  },
  {
    id: "2026-11-10-chatgpt-business-hub",
    date: "2026-11-10",
    source: "official",
    sourceName: "OpenAI 公式の発表（試験提供）",
    url: "https://openai.com/index/introducing-businesses-chatgpt/",
    title: "ChatGPTに、会社が自分の情報を登録できる場所ができ始めました",
    forClient:
      "OpenAI が、ChatGPT の中の自社の情報を会社自身が登録して直せる「Business Hub」を、試験的に始めました。日本の会社が使えるかはまだ分かりません。登録しても紹介が約束されるわけではなく、紹介先はこれまでどおりAIが選びます。だからこそ、会社名・地域・お仕事の中身を、サイトや記事に同じ言葉ではっきり書いておくことが大切です。",
    point: "entity",
    soWeAsk: "会社名・地域・お仕事の中身",
  },
  {
    id: "2026-11-02-chatgpt-search-volume",
    date: "2026-11-04",
    source: "report",
    sourceName: "報道（OpenAI の担当者の話を Gizmodo などが紹介）",
    url: "https://gizmodo.com/chatgpt-claims-to-have-achieved-20-of-googles-search-volume-2000834464",
    title: "ChatGPTの検索回数は、Googleの約2割という報道がありました",
    forClient:
      "OpenAI の担当者が「ChatGPTで検索が使われる回数は、Googleの約2割」と話したと報道されました。人数ではなく検索の回数の話で、数え方も公開されていませんが、Googleだけでなく、ChatGPTで調べる場面も増えています。お客様がふだん聞く言葉そのままの質問に答えておくと、どちらのAIにも紹介されやすくなります。",
    point: "qa",
    soWeAsk: "お客様からよく聞かれる質問と、その答え",
  },
  {
    id: "2026-10-15-google-links",
    date: "2026-10-15",
    source: "official",
    sourceName: "Google 公式ブログ",
    url: "https://blog.google/products-and-platforms/products/search/updates-ai-mode-overviews-explore-web/",
    title: "GoogleのAIの答えで、紹介元のリンクが目立つようになります",
    forClient:
      "GoogleのAIによる概要とAIモードで、答えの中のリンクが、より上に、より多く出るようになると発表されました。AIに紹介されたあと、読んだ人がそのまま問い合わせできるかが、売上の分かれ目になります。",
    point: "action",
    soWeAsk: "読んだ人に次にしてほしいこと（問い合わせ・申し込みの方法）",
    forWriter: "AIの答えのリンクから来た人がすぐ動けるように、次の一歩（問い合わせ・申し込みの方法）を、素材にある範囲で記事の中にはっきり書く。",
    forReviewer: "次の一歩（問い合わせ・申し込みの方法）が、読んだ人に分かる形で書かれているか。",
  },
  {
    id: "2026-09-chatgpt-citations",
    date: "2026-10-16",
    source: "report",
    sourceName: "調査会社の集計（MarketingProfs の紹介）",
    url: "https://www.marketingprofs.com/opinions/2026/56192/ai-update-october-16-2026-ai-news-and-views-from-the-past-week",
    title: "ChatGPTは「実際にやってみた」記事を引用しやすくなった、という調査",
    forClient:
      "ChatGPTの答えで、掲示板や百科事典の引用が減り、実際に試した記事や一次情報の引用が増えた、という調査会社の集計があります。公式の発表ではありませんが、体験を書く大切さは変わりません。",
    point: "experience",
    soWeAsk: "実際にあったご相談と、どう対応したか",
  },
  {
    id: "2026-09-29-vaer-ai-big-chains",
    date: "2026-09-29",
    source: "report",
    sourceName: "調査（Vaer AI、米国・カナダの小売）",
    url: "https://vaer.ai/insights/ai-retailer-bias-study/",
    title: "AIは、名の知れた大手を先にすすめやすい、という調査",
    forClient:
      "米国・カナダのお店選びで、AIの答え約50万件を調べたところ、大手チェーンの名前が挙がる割合は小さなお店よりずっと高かった、という調査があります（小売の話で、日本の製造業に同じ傾向があるかは分かっていません）。「近くの」と聞いても変わらず、大手が名乗れない言葉で聞かれたときに答えが変わりました。小さな会社は「何の専門で、どこで、どんな相談に強いか」を、大手には言えない言葉と実績ではっきり書いておくことが大切です。",
    point: "entity",
    soWeAsk: "何の専門で、どこで、どんな相談に強いか",
  },
  {
    id: "2026-09-24-itera-ai-shopping-japan",
    date: "2026-09-24",
    source: "report",
    sourceName: "調査（株式会社Itera、国内のアンケート）",
    url: "https://itera.co.jp/news/shopping-ai-survey",
    title: "AIの答えを見て、頼む先を変えた人が約半数、という国内の調査",
    forClient:
      "国内の調査で、買い物にAIを使った人の約半数（50.3%）が、AIの答えをきっかけに買うのをやめたり、別の会社の商品に変えたりしたことがあるそうです。きっかけは評判や口コミの書かれ方が多く、AIは「比べたときにどう見えるか」まで伝えています。検索で上にいても、比べられたときの違いと、実際にあったお客様とのやりとりが書かれていないと選ばれにくくなります。",
    point: "experience",
    soWeAsk: "実際にあったご相談と、ほかではなくあなたの会社が選ばれた理由",
  },
  {
    id: "2026-06-03-search-console-ai-report",
    date: "2026-06-03",
    source: "official",
    sourceName: "Google 検索セントラル ブログ",
    url: "https://developers.google.com/search/blog/2026/06/gen-ai-performance-reports",
    title: "AIの答えに、自分のサイトが何回出たか見られるようになりました",
    forClient:
      "Google の Search Console で、AIによる概要とAIモードに自分のサイトが出た回数を見られるようになりました（2026年8月31日からすべてのサイト）。書いた記事の効果が、少しずつ見えるようになります。",
  },
  {
    id: "2025-07-22-pew-ai-summary-clicks",
    date: "2025-07-22",
    source: "report",
    sourceName: "調査（Pew Research Center、米国）",
    url: "https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/",
    title: "AIの答えが出ると、検索1位でもクリックされにくくなる、という調査",
    forClient:
      "米国の調査で、Google にAIによる概要が出た検索では、ふつうの検索結果がクリックされる割合が約半分（15%→8%）になりました。順位が同じでも、読みに来る人は減ることがあります。だからこそ、読みに来てくれた人がその場で「ここに頼みたい」と思えて、すぐ相談できる次の一歩を書いておくことが大切です。",
    point: "action",
    soWeAsk: "読んだ人に、次に何をしてほしいか",
  },
];

/** 公式か報道かの見せ方。報道は「公式の確認なし」と必ず添える */
export const SOURCE_LABEL: Record<AioNewsSource, string> = {
  official: "公式の発表",
  report: "報道・調査（公式の確認なし）",
};

/** 新しい順に n 件 */
export function latestAioNews(n = 3): AioNewsItem[] {
  return [...AIO_NEWS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, n);
}

/** その材料に関係するニュース。公式の発表を優先し、無ければ報道のいちばん新しいもの */
export function aioNewsFor(point: AioPoint): AioNewsItem | undefined {
  const list = latestAioNews(AIO_NEWS.length).filter((n) => n.point === point);
  return list.find((n) => n.source === "official") ?? list[0];
}

/** AIへの指示に使えるのは、公式のものだけ */
const forAi = (key: "forWriter" | "forReviewer") =>
  latestAioNews(AIO_NEWS.length).flatMap((n) => (n.source === "official" && n[key] ? [`- ${n[key]}（${n.date} ${n.sourceName}）`] : []));

/** 書き手の指示に足す「最新の決まり」。無ければ空文字 */
export function aioWriterRules(): string {
  const lines = forAi("forWriter");
  return lines.length ? `\n\nAI検索の最新の決まり（${AIO_NEWS_UPDATED} 時点、公式の発表から）：\n${lines.join("\n")}` : "";
}

/** 点検役の指示に足す「最新の決まり」。無ければ空文字 */
export function aioReviewerRules(): string {
  const lines = forAi("forReviewer");
  return lines.length ? `\n\naio の点検では、AI検索の最新の決まり（${AIO_NEWS_UPDATED} 時点、公式の発表から）も確かめる：\n${lines.join("\n")}` : "";
}

/** 「2026-10-15」→「2026年10月15日」 */
export function formatNewsDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}
