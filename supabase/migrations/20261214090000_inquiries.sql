-- お客様が自分で残す「お問い合わせの記録」（2026-12-14 田村さん「問い合わせの記録を強くする」）。
-- 記事を読んだ人から問い合わせが来たら、いつ・どの記事を見て・連絡の方法・いまの様子（話し中／受注／見送り）・受注金額を残す。
-- 続けるかどうかの判断（月5万円の手応え）と、効果の実証に使う。相手の名前や連絡先は残さない（メモは200字まで）。
-- 読むのはその会社の人とコタム。足す・直す・消すのは、その会社のお客様だけ。何度流しても同じ結果になる。

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  received_on date not null default current_date,
  article_id uuid references public.articles (id) on delete set null,
  channel text not null default 'phone' check (channel in ('phone', 'form', 'mail', 'other')),
  outcome text not null default 'talking' check (outcome in ('talking', 'won', 'lost')),
  amount_yen integer check (amount_yen is null or (amount_yen >= 0 and amount_yen <= 1000000000)),
  note text not null default '' check (char_length(note) <= 200),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists inquiries_org_received_idx on public.inquiries (organization_id, received_on desc);
alter table public.inquiries enable row level security;

drop policy if exists inquiries_select on public.inquiries;
create policy inquiries_select on public.inquiries for select to authenticated using (app.is_member(organization_id));
drop policy if exists inquiries_client_insert on public.inquiries;
create policy inquiries_client_insert on public.inquiries for insert to authenticated
  with check (app.is_client(organization_id) and created_by = auth.uid());
drop policy if exists inquiries_client_update on public.inquiries;
create policy inquiries_client_update on public.inquiries for update to authenticated
  using (app.is_client(organization_id)) with check (app.is_client(organization_id));
drop policy if exists inquiries_client_delete on public.inquiries;
create policy inquiries_client_delete on public.inquiries for delete to authenticated using (app.is_client(organization_id));
grant select, insert, update, delete on public.inquiries to authenticated;

-- 1社あたりの数を止める（ためすぎを防ぐ）
create or replace function app.limit_inquiries() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.inquiries where organization_id = new.organization_id) >= 2000 then
    raise exception 'limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists inquiries_limit on public.inquiries;
create trigger inquiries_limit before insert on public.inquiries
  for each row execute function app.limit_inquiries();
