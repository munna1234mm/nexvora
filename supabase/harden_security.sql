-- Lock down vip_users and telegram_login_sessions from direct browser/anon access
-- Only the secure backend (Postgres connection) can read/write these tables
alter table public.vip_users enable row level security;
alter table public.telegram_login_sessions enable row level security;
