-- WordPress への直接投稿（有料オプション、まだ画面には出さない。2026-12-14 田村さん「裏で開発をすすめて」）。
-- wordpress_links：会社ごとのサイト・ユーザー名・アプリケーションパスワード（サーバーの鍵で暗号にしたもの）。
--   お客様の画面からは読めない（service role だけ）。つながっているかは wordpress_link_status で見る。
-- wordpress_posts：どの記事を、どの下書きに送ったか。2回目からは同じ下書きを上書きする。
-- 何度流しても同じ結果になる。

create table if not exists public.wordpress_links (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  site_url text not null check (site_url like 'https://%' and char_length(site_url) <= 300),
  username text not null check (char_length(username) between 1 and 100),
  secret_sealed text not null check (char_length(secret_sealed) <= 500),
  verified_at timestamptz,
  last_error text check (last_error is null or char_length(last_error) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.wordpress_links enable row level security;
revoke all on public.wordpress_links from anon, authenticated;

-- 秘密を含まない形で、会社の人が「つながっているか」だけ見られるようにする
create or replace function public.wordpress_link_status(org uuid)
returns table (site_url text, username text, verified_at timestamptz, last_error text)
language sql stable security definer set search_path = public as $$
  select l.site_url, l.username, l.verified_at, l.last_error
  from public.wordpress_links l
  where l.organization_id = org and app.is_member(org);
$$;
revoke all on function public.wordpress_link_status(uuid) from public, anon;
grant execute on function public.wordpress_link_status(uuid) to authenticated;

create table if not exists public.wordpress_posts (
  article_id uuid primary key references public.articles (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  wp_post_id bigint not null,
  edit_url text not null check (char_length(edit_url) <= 500),
  link text not null default '' check (char_length(link) <= 500),
  posted_at timestamptz not null default now(),
  posted_by uuid references auth.users (id) on delete set null
);
create index if not exists wordpress_posts_org_idx on public.wordpress_posts (organization_id);
alter table public.wordpress_posts enable row level security;
drop policy if exists wordpress_posts_select on public.wordpress_posts;
create policy wordpress_posts_select on public.wordpress_posts for select to authenticated using (app.is_member(organization_id));
revoke insert, update, delete on public.wordpress_posts from anon, authenticated;
grant select on public.wordpress_posts to authenticated;
