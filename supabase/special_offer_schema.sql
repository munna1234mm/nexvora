-- Add Special Offer & Live Countdown Timer fields to payment_settings
alter table public.payment_settings
  add column if not exists offer_enabled boolean not null default true,
  add column if not exists offer_title text not null default 'CRAZY LIMITED-TIME DEAL',
  add column if not exists offer_reason text not null default 'Strictly limited-time entry price! Price goes back up very soon.',
  add column if not exists original_price_usd numeric(10, 2) not null default 40.00,
  add column if not exists offer_ends_at timestamptz;
