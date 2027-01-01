-- Clean up fake spoofed pentest accounts (and cascade-delete their fake transactions)
delete from public.vip_users
where (telegram_id between 4087000000 and 4089000000)
   or telegram_username like 'r4280_%'
   or telegram_username like 'race4140_%'
   or telegram_username = 'persist4087';

-- Normalize existing TxIDs to lowercase and enforce case-insensitive uniqueness
update public.payment_transactions set txid = lower(trim(txid));
create unique index if not exists idx_payment_tx_lower_txid
  on public.payment_transactions (lower(txid));
