-- Add Binance Pay ID to payment_settings and allow BINANCE_PAY network in transactions
alter table public.payment_settings
  add column if not exists binance_pay_id text default '';

alter table public.payment_transactions
  drop constraint if exists payment_transactions_network_check;

alter table public.payment_transactions
  add constraint payment_transactions_network_check
  check (network in ('BINANCE_PAY', 'BEP20', 'ERC20', 'TRC20'));
