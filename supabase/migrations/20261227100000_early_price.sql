-- 先着の段階価格（2026-12-27 田村さん：先着10社 月2万円・次の10社 3万円・次の10社 4万円（税抜）、続けるかぎりその値段）。
-- 会社ごとの先着価格（税込の月額）を写し、請求前日のメールとマイページの金額を正しく出すために使う。何度流しても同じになる。
alter table public.org_billing add column if not exists early_price_yen integer;
