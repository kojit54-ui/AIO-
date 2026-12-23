-- 資料請求（/shiryo）と、そのあとのメール（docs/DECISIONS.md 2026-12-23 田村さん「資料請求もあってよい。リストへ定期的にメルマガを」）。
-- - 書く・読むのはサーバー（service role、/api/leads・/api/cron/lead-mail・管理画面）だけ。画面（anon・authenticated）からは読めない・書けない
-- - 同じメールは1行（もう一度請求されたら、会社名などを新しくする。送ったメールの進み具合はそのまま）
-- - mail_opt_in：読みものの新着などをメールで受け取ることに同意したか（特定電子メール法の同意の記録。同意した日時は created_at・updated_at）
-- - step：資料のあとに送ったヒントの数（0〜3）。last_digest_on：最後に「えらばれ便り」を送った日（日本時間）
-- 何度流しても同じ結果になる。

create table if not exists public.lead_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) between 6 and 254 and email = lower(email)),
  company text not null check (char_length(company) between 1 and 100),
  name text not null check (char_length(name) between 1 and 50),
  industry text not null default '' check (char_length(industry) <= 50),
  employees text check (employees is null or employees in ('1', '2-9', '10-29', '30+')),
  interest text not null default '' check (char_length(interest) <= 300),
  source text not null default 'shiryo' check (source ~ '^[a-z0-9_-]{1,40}$'),
  mail_opt_in boolean not null default false,
  unsubscribed_at timestamptz,
  step smallint not null default 0 check (step between 0 and 3),
  last_mailed_at timestamptz,
  last_digest_on date,
  request_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists lead_requests_email_idx on public.lead_requests (email);
create index if not exists lead_requests_created_idx on public.lead_requests (created_at desc);
alter table public.lead_requests enable row level security;
revoke all on public.lead_requests from public;
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on public.lead_requests from %I', r);
    end if;
  end loop;
end $$;

-- 毎朝10時（日本時間）に、送る日が来た人へメールを送る。pg_cron・pg_net の無いデータベースでは何もしない
-- （call_site_job は 20261110080000_scheduler_pg_cron.sql で作ったもの）
do $outer$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron')
     or not exists (select 1 from pg_proc where proname = 'call_site_job') then
    raise notice 'pg_cron か call_site_job が無いので、資料請求のメールの自動作業の登録を飛ばします';
    return;
  end if;
  perform cron.schedule('site-lead-mail', '0 1 * * *', $job$select public.call_site_job('/api/cron/lead-mail')$job$);
end
$outer$;
