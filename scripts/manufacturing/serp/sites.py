#!/usr/bin/env python3
"""検索上位100ページの「調べ先リスト」を持ち、毎回そこから読む分を取り出す。

使い方（リポジトリの直下で）:
  # 1) ラッコの search-rank-history-serp の結果（JSON か、順位・URL・題名の TSV）をリストに足す
  python3 scripts/manufacturing/serp/sites.py add <業種> <serp結果.json> [<serp結果.json> ...]
  # 2) まだ読んでいないページを、1ドメイン1件ずつ N 件取り出して班の数に分ける
  python3 scripts/manufacturing/serp/sites.py next --n 60 --teams 6 --out /tmp/mfg-research
  # 3) 班が読み終えたら、読んだ印をつける（読めなかったものは unreadable）
  python3 scripts/manufacturing/serp/sites.py done /tmp/mfg-research/serp_batch.json [--unreadable URL ...]
  # 4) 残りの数を見る
  python3 scripts/manufacturing/serp/sites.py stats
"""
import argparse
import datetime
import json
import os
import sys
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
LIST = os.path.join(HERE, "sites.json")

# 読んでも知識表に役立たないことが多いもの（動画・SNS・Q&A・通販の一覧・求人の一覧）
SKIP_DOMAINS = (
    "youtube.com", "x.com", "twitter.com", "instagram.com", "facebook.com", "tiktok.com",
    "chiebukuro.yahoo.co.jp", "detail.chiebukuro.yahoo.co.jp", "oshiete.goo.ne.jp", "okwave.jp",
    "amazon.co.jp", "rakuten.co.jp", "item.rakuten.co.jp", "shopping.yahoo.co.jp", "monotaro.com",
    "indeed.com", "jp.indeed.com", "townwork.net", "baitoru.com", "en-gage.net", "mynavi.jp",
    "wikipedia.org", "ja.wikipedia.org", "pinterest.com", "pinterest.jp",
)


def today():
    return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d")


def load():
    if not os.path.exists(LIST):
        return {"keywords": [], "pages": []}
    with open(LIST, encoding="utf-8") as f:
        return json.load(f)


def save(d):
    with open(LIST, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write("\n")


def domain_of(url):
    host = (urlparse(url).hostname or "").lower()
    return host[4:] if host.startswith("www.") else host


def skipped(dom):
    return any(dom == s or dom.endswith("." + s) for s in SKIP_DOMAINS)


def read_serp(path):
    """ラッコの返事（JSON）か、書き写した TSV（1行目「# 検索語<TAB>日付」、以降「順位<TAB>URL<TAB>題名」）を読む。"""
    with open(path, encoding="utf-8") as f:
        text = f.read()
    if text.lstrip().startswith("{"):
        raw = json.loads(text)
        return raw.get("data", raw)
    kw, fetched, items = "", None, []
    for line in text.splitlines():
        if not line.strip():
            continue
        if line.startswith("#"):
            head = line.lstrip("# ").split("\t")
            kw = head[0].strip()
            fetched = head[1].strip() if len(head) > 1 else None
            continue
        cols = line.split("\t")
        if len(cols) < 2:
            continue
        items.append({"position": int(cols[0]), "page": {"url": cols[1].strip(), "title": cols[2].strip() if len(cols) > 2 else ""}})
    return {"summary": {"keyword": kw, "fetchedDate": fetched}, "items": items}


def cmd_add(a):
    d = load()
    have = {p["url"] for p in d["pages"]}
    added = 0
    for path in a.files:
        data = read_serp(path)
        kw = data.get("summary", {}).get("keyword") or ""
        fetched = data.get("summary", {}).get("fetchedDate") or today()
        if kw and kw not in [k["keyword"] for k in d["keywords"]]:
            d["keywords"].append({"keyword": kw, "industry": a.industry, "fetched": fetched})
        for it in data.get("items", []):
            page = it.get("page") or {}
            url = page.get("url")
            if not url or url in have:
                continue
            dom = domain_of(url)
            d["pages"].append({
                "url": url,
                "domain": dom,
                "title": (page.get("title") or "")[:120],
                "keyword": kw,
                "industry": a.industry,
                "position": it.get("position"),
                "status": "skip" if skipped(dom) else "new",
                "read": None,
            })
            have.add(url)
            added += 1
    save(d)
    print(f"added {added} pages (total {len(d['pages'])})")


def cmd_next(a):
    d = load()
    done_domains = {p["domain"] for p in d["pages"] if p["status"] in ("done", "unreadable")}
    picked, seen = [], set()
    # 順位の高いもの、まだ読んでいないドメインを先に
    for p in sorted(d["pages"], key=lambda p: (p["status"] != "new", p["domain"] in done_domains, p.get("position") or 999)):
        if p["status"] != "new" or p["domain"] in seen:
            continue
        picked.append(p)
        seen.add(p["domain"])
        if len(picked) >= a.n:
            break
    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, "serp_batch.json"), "w", encoding="utf-8") as f:
        json.dump(picked, f, ensure_ascii=False, indent=1)
    for t in range(a.teams):
        part = picked[t::a.teams]
        with open(os.path.join(a.out, f"serp_team{t + 1}.json"), "w", encoding="utf-8") as f:
            json.dump(part, f, ensure_ascii=False, indent=1)
        print(f"team{t + 1}: {len(part)} pages")
    print(f"picked {len(picked)} (left new: {sum(p['status'] == 'new' for p in d['pages']) - len(picked)})")


def cmd_done(a):
    d = load()
    with open(a.batch, encoding="utf-8") as f:
        urls = {p["url"] for p in json.load(f)}
    bad = set(a.unreadable or [])
    n = 0
    for p in d["pages"]:
        if p["url"] in urls:
            p["status"] = "unreadable" if p["url"] in bad else "done"
            p["read"] = today()
            n += 1
    save(d)
    print(f"marked {n} ({len(bad)} unreadable)")


def cmd_stats(a):
    d = load()
    from collections import Counter
    c = Counter(p["status"] for p in d["pages"])
    print("keywords", len(d["keywords"]), "pages", len(d["pages"]), dict(c))
    by = Counter(p["industry"] for p in d["pages"] if p["status"] == "new")
    print("new by industry", dict(by))


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("add"); s.add_argument("industry"); s.add_argument("files", nargs="+"); s.set_defaults(f=cmd_add)
    s = sub.add_parser("next"); s.add_argument("--n", type=int, default=60); s.add_argument("--teams", type=int, default=6)
    s.add_argument("--out", default="/tmp/mfg-research"); s.set_defaults(f=cmd_next)
    s = sub.add_parser("done"); s.add_argument("batch"); s.add_argument("--unreadable", nargs="*"); s.set_defaults(f=cmd_done)
    s = sub.add_parser("stats"); s.set_defaults(f=cmd_stats)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    sys.exit(main())
