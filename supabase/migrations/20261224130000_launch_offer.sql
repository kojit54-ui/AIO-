-- はじめの3社の特典（最初の3か月は半額、2026-12-24 田村さん決定）。
-- 特典が終わる時刻を写し、請求前日のメールとマイページの金額を正しく出すために使う。何度流しても同じになる。
alter table public.org_billing add column if not exists launch_offer_until timestamptz;
