-- Run in the Supabase SQL editor.
create table if not exists public.coupons (
  code text primary key,                 -- always stored UPPERCASE
  percent_off int check (percent_off between 1 and 99),
  amount_off_cents int check (amount_off_cents > 0),
  min_subtotal_cents int not null default 0,  -- order must be at least this before the discount
  starts_at timestamptz,
  expires_at timestamptz,
  max_uses int,                          -- total redemptions across everyone, null = unlimited
  one_per_email boolean not null default false,  -- each customer email can use it once
  active boolean not null default true,
  created_at timestamptz not null default now(),
  -- exactly one of percent or dollar amount
  check ((percent_off is null) <> (amount_off_cents is null)),
  check (code = upper(code))
);

alter table public.coupons enable row level security;  -- no policies: server only

alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists discount_cents int not null default 0;

-- Examples (edit, then run one at a time):
-- insert into public.coupons (code, percent_off, expires_at)
--   values ('WELCOME10', 10, '2027-01-31');
-- insert into public.coupons (code, amount_off_cents, max_uses, one_per_email)
--   values ('FIVEOFF', 500, 50, true);
-- To switch a code off:  update public.coupons set active = false where code = 'FIVEOFF';
