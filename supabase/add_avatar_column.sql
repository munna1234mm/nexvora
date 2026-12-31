-- Add Telegram profile photo file_id column to vip_users
alter table public.vip_users
  add column if not exists avatar_file_id text;
