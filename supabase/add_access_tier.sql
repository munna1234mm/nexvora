-- Add Free vs VIP access tier to methods table
alter table public.methods
  add column if not exists access_tier text not null default 'vip'
  check (access_tier in ('free', 'vip'));
