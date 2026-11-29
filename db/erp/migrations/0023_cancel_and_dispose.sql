-- =====================================================================
--  BUMEX ERP — migration 0023: a payroll or a year's depreciation cancelled, an asset disposed of
--  Applies on top of 0001–0022.
--
--  Asked on 2026-11-29 (the documentation's findings, part 11 and 12):
--  1. The year's depreciation: the engine posts a top-up when an asset is added after the year's run ("never doubles"),
--     but the unique index of 0002 refused a second posted run for the year. The index goes; a run can also be
--     cancelled (its entry reversed by the engine), and the amounts it added go back to the assets.
--  2. The payroll: a month posted with a mistake could not be posted again (its entry reversed in the Journals left
--     the run "posted"). A posted run may now become "reversed" (its entry reversed in the same change), nothing else
--     about it changes, and the month is free again (the unique index counts the posted runs only).
--  3. Disposals: "Cédé · sorti" posted nothing. asset_disposal (0001) now keeps its floor, where the price came in,
--     the year's depreciation run up to the date, a reason and a status (posted, cancelled); one posted disposal per
--     asset. The entry is the engine's (asset_disposal.v1).
--  4. Supplier invoices: the approval thresholds (100 000 and 500 000) were the same for every floor; each sets its
--     own now (Comptabilité › Journaux · tiers › Règles de gestion).
-- =====================================================================
set search_path to erp, public;

-- 1. depreciation runs: several a year, a run cancelled
drop index if exists erp.depreciation_run_year;

create or replace function erp.depreciation_run_cancel() returns trigger
language plpgsql as $$
begin
  if NEW.status is distinct from OLD.status then
    if not (OLD.status = 'posted' and NEW.status = 'cancelled') then
      raise exception 'a depreciation run only goes from posted to cancelled' using errcode = 'P0002';
    end if;
    update erp.asset a set accumulated = greatest(0, a.accumulated - l.amount)
      from erp.depreciation_run_line l
     where l.run_id = NEW.id and a.id = l.asset_id;
  end if;
  return NEW;
end $$;
drop trigger if exists depreciation_run_cancel on erp.depreciation_run;
create trigger depreciation_run_cancel after update of status on erp.depreciation_run
  for each row execute function erp.depreciation_run_cancel();

-- 2. payroll runs: posted → reversed
alter table erp.payroll_run drop constraint if exists payroll_run_status_check;
alter table erp.payroll_run add constraint payroll_run_status_check check (status in ('simulated', 'posted', 'reversed'));

create or replace function erp.payroll_run_guard() returns trigger
language plpgsql as $$
begin
  -- a posted payroll is never recalculated: lines and totals freeze with the entry; it may only be cancelled
  if OLD.status in ('posted', 'reversed')
     and (NEW.gross <> OLD.gross or NEW.net <> OLD.net or NEW.journal_entry_id is distinct from OLD.journal_entry_id) then
    raise exception 'payroll % is posted and cannot change', OLD.month using errcode = 'P0002';
  end if;
  if OLD.status = 'posted' and NEW.status not in ('posted', 'reversed') then
    raise exception 'payroll % is posted: it can only be cancelled', OLD.month using errcode = 'P0002';
  end if;
  if OLD.status = 'reversed' and NEW.status <> 'reversed' then
    raise exception 'payroll % was cancelled: post the month again', OLD.month using errcode = 'P0002';
  end if;
  if NEW.status = 'posted' and NEW.journal_entry_id is null then
    raise exception 'a posted payroll carries its journal entry' using errcode = 'P0002';
  end if;
  return NEW;
end $$;

-- 3. disposals
alter table erp.asset_disposal
  add column if not exists entity_id        uuid references erp.entity(id),
  add column if not exists bank_account_id  uuid references erp.bank_account(id),
  add column if not exists run_id           uuid references erp.depreciation_run(id),
  add column if not exists reason           text,
  add column if not exists status           text not null default 'posted';
alter table erp.asset_disposal drop constraint if exists asset_disposal_status_check;
alter table erp.asset_disposal add constraint asset_disposal_status_check check (status in ('posted', 'cancelled'));
update erp.asset_disposal d set entity_id = a.entity_id from erp.asset a where a.id = d.asset_id and d.entity_id is null;
create unique index if not exists asset_disposal_posted on erp.asset_disposal (asset_id) where status = 'posted';

-- 4. the supplier invoices' approval thresholds, per floor (TTC, functional currency; were 100 000 and 500 000 for all)
alter table erp.entity
  add column if not exists approval_manager_threshold numeric(20,2) not null default 100000 check (approval_manager_threshold >= 0),
  add column if not exists approval_partner_threshold numeric(20,2) not null default 500000;
alter table erp.entity drop constraint if exists entity_approval_thresholds_check;
alter table erp.entity add constraint entity_approval_thresholds_check check (approval_partner_threshold >= approval_manager_threshold);
