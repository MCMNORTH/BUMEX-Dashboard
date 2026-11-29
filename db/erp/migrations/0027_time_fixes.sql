-- =====================================================================
--  BUMEX ERP — migration 0027: the Temps room's fixes (2026-11-29)
--  Applies on top of 0001–0026.
--
--  - A week is a person's, whatever the floor of its missions: since 0015 a person logs time on another floor's
--    mission (its team, a ticket of theirs), the week sent holds those lines, and sending it locks them
--    (erp.time_entry_guard). Its reviewers are the administrators and the managers of the person's entity
--    (work.timesheet_week.entity_id), who could read only the lines on their own floor's missions: they approved a week
--    they could not see. A manager now reads the lines of their entity's people too, the test floor's apart.
--  - The Monday reminder (work.queue_weekly_timesheet_reminders) is about the person's week: it opens their sheet on
--    that week (subject 'timesheet', 'mine:<Monday>', lib/timesheet/link.ts) rather than the home page.
-- =====================================================================
set search_path to erp, public;

-- a manager whose home entity is the person's
create or replace function work.is_person_manager(p_person text) returns boolean
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select work.actor_class() = 'manager' and exists (
    select 1 from work.person p join work.person me on me.entity_code = p.entity_code
     where p.id = p_person and me.id = erp.actor_id()) $$;
alter function work.is_person_manager(text) owner to work_reader;
grant execute on function work.is_person_manager(text) to erp_app;
revoke execute on function work.is_person_manager(text) from public;

-- as 0013 left it, and the lines of the manager's people (never the test floor's: no review there)
drop policy if exists read on erp.time_entry;
create policy read on erp.time_entry for select
  using (work.inside() or ((user_id = erp.actor_id() or work.actor_class() = 'admin' or work.is_entity_manager(entity_id)
                            or (work.is_person_manager(user_id) and not erp.is_test_entity(entity_id)))
                           and not work.hidden(erp.is_test_entity(entity_id))));

-- as 0008 wrote it, the notification's subject apart
create or replace function work.queue_weekly_timesheet_reminders(p_week_start date) returns integer
language plpgsql as $$
declare v_count integer;
begin
  if extract(isodow from p_week_start) <> 1 then
    raise exception 'The timesheet reminder week must start on a Monday.';
  end if;
  with eligible as (
    select p.id, p.entity_code
      from work.person p join erp.user_access u on u.user_id = p.id
     where not (u.erp_role = 'staff' and coalesce(u.modules = array['reports']::text[], false))
       and p.availability_status <> 'inactive' and trim(p.email) <> ''
       and not exists (select 1 from work.timesheet_week w where w.user_id = p.id and w.week_start = p_week_start and w.status in ('submitted', 'approved'))
       and not exists (select 1 from work.timesheet_auto_reminder r where r.user_id = p.id and r.week_start = p_week_start)
  ), reminded as (
    insert into work.timesheet_auto_reminder (user_id, week_start, entity_id)
    select e.id, p_week_start, (select x.id from erp.entity x where x.code = e.entity_code) from eligible e
    returning user_id
  )
  insert into work.notification (user_id, type, title, body, subject_type, subject_id)
  select r.user_id, 'deadline', 'Rappel : timesheet à envoyer',
         'Votre timesheet de la semaine du ' || to_char(p_week_start, 'DD/MM/YYYY') || ' n’est pas soumise. Merci de la compléter et de l’envoyer dans BUMEX.',
         'timesheet', 'mine:' || to_char(p_week_start, 'YYYY-MM-DD')
    from reminded r;
  get diagnostics v_count = row_count;
  return v_count;
end $$;
