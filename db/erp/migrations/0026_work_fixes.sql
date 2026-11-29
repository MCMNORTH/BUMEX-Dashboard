-- =====================================================================
--  BUMEX ERP — migration 0026: the work's fixes of 2026-11-29
--  Applies on top of 0001–0025.
--
--  - "New ticket created" and "Ticket updated" were stored as comments (type 'comment'), so My work's "Mentions and
--    comments" listed them with the real comments and mentions. They are changes on a mission's tickets: written as
--    'status_change' from now on (lib/tickets/service.ts, lib/mail/sync.ts), and those already stored are set so here.
--    Their title and text are unchanged (lib/notifications/localize.ts translates them by their text, not their type);
--    nothing is e-mailed again (the e-mails are queued on insert only).
-- =====================================================================
set search_path to erp, public;

update work.notification
   set type = 'status_change'
 where type = 'comment'
   and title in ('New ticket created', 'Ticket updated');
