-- ============================================================
-- Nexvora VIP — Admin Auto-VIP Invite Links Schema
-- ============================================================
create table if not exists public.vip_invite_links (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  label text,
  max_uses integer not null default 1, -- 0 means unlimited
  used_count integer not null default 0,
  is_active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now()
);

-- Track which users redeemed which invite (prevents same user burning multiple uses)
create table if not exists public.vip_invite_redemptions (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null references public.vip_invite_links (id) on delete cascade,
  user_id uuid not null references public.vip_users (id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  unique (invite_id, user_id)
);

alter table public.vip_invite_links enable row level security;
alter table public.vip_invite_redemptions enable row level security;
