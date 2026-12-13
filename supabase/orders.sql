-- Run in the Supabase SQL editor.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  product_id text not null,
  product_name text not null,
  quantity int not null default 1 check (quantity between 1 and 10),
  amount_cents int not null,
  name text not null,
  email text not null,
  phone text,
  address jsonb not null,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'shipped', 'cancelled')),
  tracking text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  shipped_at timestamptz
);

-- Two pending orders can never share the same amount. This is what makes
-- "match the payment by amount" safe, even if two people check out at once.
create unique index if not exists orders_pending_amount_uniq
  on public.orders (amount_cents) where status = 'pending';

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

-- Lock the table down. No policies means the anon key can read nothing.
-- Only the server (service role key) can touch it.
alter table public.orders enable row level security;
