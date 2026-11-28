-- =====================================================================
--  BUMEX ERP — migration 0022: sign-in attempts, counted
--  Applies on top of 0001–0021.
--
--  Asked on 2026-11-28 (security): the login and "forgot password" pages had no limit of their own, only Google's. Each
--  failed sign-in and each reset request leaves a row here, keyed by the address (hashed: an address typed by mistake
--  is not kept in clear) or by the caller's IP; lib/auth/throttle.ts counts them over a window and refuses beyond the
--  limit. A successful sign-in clears its address's failures. Rows older than a day are dropped as new ones come.
--  The server's own session only (the system role): no person's session reads or writes it.
-- =====================================================================
set search_path to erp, public;

create table if not exists work.auth_attempt (
  id    bigserial primary key,
  key   text not null,                    -- 'email:<sha256>' | 'ip:<address>' | 'reset:<sha256>' | 'reset-ip:<address>'
  at    timestamptz not null default now()
);
create index if not exists auth_attempt_key_at on work.auth_attempt (key, at);
create index if not exists auth_attempt_at on work.auth_attempt (at);

alter table work.auth_attempt enable row level security;
alter table work.auth_attempt force row level security;
drop policy if exists system on work.auth_attempt;
create policy system on work.auth_attempt for all using (erp.actor_role() = 'system') with check (erp.actor_role() = 'system');

grant select, insert, delete on work.auth_attempt to erp_app;
grant usage, select on sequence work.auth_attempt_id_seq to erp_app;
