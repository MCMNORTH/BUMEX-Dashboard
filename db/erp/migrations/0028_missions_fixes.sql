-- =====================================================================
--  BUMEX ERP — migration 0028: the Missions room's fixes (2026-11-29)
--  Applies on top of 0001–0027.
--
--  - A mission's completion date. The Missions room's « Facturation » tab listed the finished files under « Terminé le »
--    with their deadline: erp.engagement kept no completion date. It keeps one now, completed_at, set by the database
--    the day the mission becomes « Terminée » (completed) and cleared when it is reopened (a mission completed again
--    takes its new date). A mission inserted as completed keeps the date it is given, else the day of its insertion
--    (the seeds give theirs). One already completed takes the day the history recorded its move to « Terminée »
--    (work.activity, "Changed project status to completed"), or its creation as completed; with neither, none: the
--    screen then shows its deadline and says so (vanguard/ui/panels/Other.tsx).
-- =====================================================================
set search_path to erp, public;

alter table erp.engagement add column if not exists completed_at date;

-- the missions completed before this migration: the day their history says so, when it does (before the trigger, which
-- would date them today)
update erp.engagement e
   set completed_at = coalesce(
         (select max(a.created_at)::date from work.activity a
           where a.subject_type = 'project' and a.subject_id = e.id::text and a.action = 'Changed project status to completed'),
         (select min(a.created_at)::date from work.activity a
           where a.subject_type = 'project' and a.subject_id = e.id::text and a.action like 'Created project %'
             and not exists (select 1 from work.activity b where b.subject_type = 'project' and b.subject_id = e.id::text
                                                             and b.action like 'Changed project status to %')))
 where e.status = 'completed' and e.completed_at is null;

-- the day it becomes completed; none while it is not
create or replace function erp.engagement_completed_at() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if new.status <> 'completed' then
    new.completed_at := null;
  elsif tg_op = 'INSERT' then
    new.completed_at := coalesce(new.completed_at, current_date);
  elsif old.status <> 'completed' then
    new.completed_at := current_date;
  end if;
  return new;
end $$;
drop trigger if exists engagement_completed_at on erp.engagement;
create trigger engagement_completed_at before insert or update of status on erp.engagement
  for each row execute function erp.engagement_completed_at();
-- a trigger's function, never called directly (as 0008's)
revoke execute on function erp.engagement_completed_at() from public;
