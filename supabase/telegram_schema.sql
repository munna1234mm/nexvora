-- ============================================================
-- Nexvora VIP — Telegram Auth & Methods Schema (Supabase)
-- ============================================================

-- 1. Telegram VIP Users table
create table if not exists public.vip_users (
  id uuid primary key default gen_random_uuid(),
  telegram_id bigint unique not null,
  telegram_username text,
  full_name text not null,
  role text not null default 'member' check (role in ('member', 'admin')),
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Telegram One-Click Login Sessions
create table if not exists public.telegram_login_sessions (
  code text primary key,
  status text not null default 'pending' check (status in ('pending', 'approved', 'consumed', 'expired')),
  user_id uuid references public.vip_users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes')
);

-- 3. Methods table (ensure compatible with Telegram admins)
create table if not exists public.methods (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'সাধারণ',
  summary text,
  content text not null,
  video_url text,
  video_path text,
  is_published boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Drop old FK on methods.created_by if it referenced profiles(id)
alter table public.methods drop constraint if exists methods_created_by_fkey;

-- 4. Supabase Storage Bucket for Uploaded Videos
insert into storage.buckets (id, name, public)
values ('method-videos', 'method-videos', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can stream method videos" on storage.objects;
create policy "Anyone can stream method videos"
  on storage.objects for select
  using (bucket_id = 'method-videos');
