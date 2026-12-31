-- ============================================================
-- Nexvora VIP — Payment Settings & Crypto Transactions Schema
-- ============================================================

-- 1. Single-row Payment & Binance API Settings (strictly server-only via RLS)
create table if not exists public.payment_settings (
  id integer primary key default 1 check (id = 1),
  vip_price_usd numeric(10, 2) not null default 20.00,
  bep20_address text default '',
  erc20_address text default '',
  trc20_address text default '',
  binance_api_key text default '',
  binance_api_secret text default '',
  updated_at timestamptz not null default now()
);

insert into public.payment_settings (id, vip_price_usd)
values (1, 20.00)
on conflict (id) do nothing;

-- 2. Crypto Deposit Transactions (Auto-Verified via Binance or Admin Approved)
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.vip_users (id) on delete cascade,
  network text not null check (network in ('BEP20', 'ERC20', 'TRC20')),
  coin text not null default 'USDT',
  amount numeric(12, 4) not null default 20.00,
  txid text unique not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  verification_method text not null default 'binance_auto',
  binance_note text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- Enable strict Row Level Security (only secure backend Postgres can read/write)
alter table public.payment_settings enable row level security;
alter table public.payment_transactions enable row level security;
