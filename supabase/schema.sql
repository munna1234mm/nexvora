-- ============================================================
-- Nexvora VIP — Supabase Database & Storage Schema
-- Run this entire script in: Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Profiles table (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'member' check (role in ('member', 'admin')),
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Methods table (Title, Detailed Description, Video)
create table if not exists public.methods (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'সাধারণ',
  summary text,
  content text not null,
  video_url text,
  video_path text,
  is_published boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Automatic profile creation when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, is_premium)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'member',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Helper functions for RLS (avoids infinite recursion)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_premium_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (is_premium = true or role = 'admin')
  );
$$;

-- 5. Safe public catalog function (returns ONLY titles & metadata, NEVER secret content/video)
create or replace function public.get_method_titles()
returns table (
  id uuid,
  title text,
  category text,
  summary text,
  has_video boolean,
  is_published boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    m.id,
    m.title,
    m.category,
    m.summary,
    (m.video_url is not null and m.video_url <> '') as has_video,
    m.is_published,
    m.created_at
  from public.methods m
  where m.is_published = true or public.is_admin()
  order by m.created_at desc;
$$;

-- 6. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.methods enable row level security;

-- Profiles Policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own name" on public.profiles;
create policy "Users can update own name"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and is_premium = (select is_premium from public.profiles where id = auth.uid())
  );

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  using (public.is_admin());

-- Methods Policies (ONLY Premium users & Admins can read full method content & video)
drop policy if exists "Premium users can view published methods" on public.methods;
create policy "Premium users can view published methods"
  on public.methods for select
  using (
    (is_published = true and public.is_premium_or_admin())
    or public.is_admin()
  );

drop policy if exists "Admins can insert methods" on public.methods;
create policy "Admins can insert methods"
  on public.methods for insert
  with check (public.is_admin());

drop policy if exists "Admins can update methods" on public.methods;
create policy "Admins can update methods"
  on public.methods for update
  using (public.is_admin());

drop policy if exists "Admins can delete methods" on public.methods;
create policy "Admins can delete methods"
  on public.methods for delete
  using (public.is_admin());

-- 7. Supabase Storage Bucket for Uploaded Videos
insert into storage.buckets (id, name, public)
values ('method-videos', 'method-videos', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can stream method videos" on storage.objects;
create policy "Anyone can stream method videos"
  on storage.objects for select
  using (bucket_id = 'method-videos');

drop policy if exists "Admins can upload method videos" on storage.objects;
create policy "Admins can upload method videos"
  on storage.objects for insert
  with check (bucket_id = 'method-videos' and public.is_admin());

drop policy if exists "Admins can update method videos" on storage.objects;
create policy "Admins can update method videos"
  on storage.objects for update
  using (bucket_id = 'method-videos' and public.is_admin());

drop policy if exists "Admins can delete method videos" on storage.objects;
create policy "Admins can delete method videos"
  on storage.objects for delete
  using (bucket_id = 'method-videos' and public.is_admin());

-- ============================================================
-- IMPORTANT: After creating your own account on the website,
-- run the line below (replacing with YOUR email) to become Admin:
--
-- update public.profiles
-- set role = 'admin', is_premium = true
-- where email = 'your-email@example.com';
-- ============================================================
