-- =====================================================================
--  BUMEX ERP — migration 0025: the treasury's fixes
--  Applies on top of 0001–0024.
--
--  Asked on 2026-11-29 (the documentation's findings, treasury):
--  1. The cash threshold (entity.cash_threshold, 0001) can now be set in Banque › Comptes by a partner, the finance
--     lead or the administrator (engine setCashThreshold, written by the entity writer). The engine refuses a negative
--     amount; the database does too.
--  The other fixes need no schema change: a statement line matched to a supplier payment or a loan instalment already
--  posted takes that payment's entry (bank_transaction.journal_entry_id, 0001), as a receipt's did; a line repeated in
--  one imported file is keyed by its rank (bank_transaction.import_hash keeps its unique index).
-- =====================================================================
set search_path to erp, public;

update erp.entity set cash_threshold = 0 where cash_threshold < 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entity_cash_threshold_check' and conrelid = 'erp.entity'::regclass) then
    alter table erp.entity add constraint entity_cash_threshold_check check (cash_threshold >= 0);
  end if;
end $$;
