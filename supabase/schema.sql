-- Exécuter une fois dans le SQL Editor du projet Supabase.
create table public.workout_notebooks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 20971520),
  revision bigint not null default 1
);
alter table public.workout_notebooks enable row level security;
revoke all on public.workout_notebooks from anon;
grant select, insert, update, delete on public.workout_notebooks to authenticated;
create policy "Read own notebook" on public.workout_notebooks for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own notebook" on public.workout_notebooks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own notebook" on public.workout_notebooks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own notebook" on public.workout_notebooks for delete to authenticated using ((select auth.uid()) = user_id);
