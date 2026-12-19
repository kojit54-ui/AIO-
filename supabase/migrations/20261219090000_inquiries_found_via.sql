-- お問い合わせの記録に「どこで知ったか」を足す（2026-12-19 田村さん「足す」。docs/COMPETITOR_RESEARCH.md）。
-- AI（ChatGPTなど）・検索・紹介・展示会などで分けて数え、AIOの効果を数字で確かめる。聞いていなければ null。
-- 何度流しても同じ結果になる。読み書きの決まり（RLS）は inquiries のまま。

alter table public.inquiries add column if not exists found_via text;
alter table public.inquiries drop constraint if exists inquiries_found_via_check;
alter table public.inquiries add constraint inquiries_found_via_check
  check (found_via is null or found_via in ('ai', 'search', 'referral', 'event', 'existing', 'other'));
