-- Private saved planning sessions. Team membership will use a separate migration.
create table public.plans (
 owner_id text primary key default auth.uid(),
 revision integer not null default 1 check (revision > 0),
 board jsonb not null check (jsonb_typeof(board) = 'object' and octet_length(board::text) <= 64000)
);
alter table public.plans enable row level security;
create policy own_plans on public.plans for all to authenticated
 using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
grant select,insert,update,delete on public.plans to authenticated;
