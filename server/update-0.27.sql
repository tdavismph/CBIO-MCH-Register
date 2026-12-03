-- CBIO+ MCH Register, update for build 0.27: the boundary of the project area.
-- Run once in the Supabase SQL editor of the cbio-home-visit-register project. It can be run again without harm.
-- A Supervisor or an Administrator marks points along the edge of the area where the programme works. The Register joins them
-- into a boundary, shows it on every map, and tells an Enumerator when a house lies outside it.
-- It changes no records and adds no table. Running the whole of setup.sql again has the same effect.

-- Guard: stop at once if this is the CMD Register's database and not the CBIO+ MCH Register's.
do $guard$
declare n bigint := 0;
begin
  if to_regclass('public.cmd_workers') is not null then
    execute 'select count(*) from public.cmd_workers' into n;
    if n > 0 then
      raise exception 'WRONG PROJECT: this database holds the CMD Register (cmd_workers has % rows). This script is for the CBIO+ MCH Register. Nothing was changed. Open the Supabase project "cbio-home-visit-register" and run it there.', n;
    end if;
  end if;
end $guard$;

-- ---------- boundary of the project area (build 0.27)
-- Points along the edge of the area where the programme works, joined in order, in one or more areas, and the households that the
-- supervisor has judged to lie outside the project. It holds no health information. Kept whole in a settings row: 'bound' for the
-- country database, or 'bound:<programme>' for a programme. Only an Administrator or a Supervisor may change it. p_base is the
-- version the tablet last saw: if another person has saved a different version since, nothing is stored and the current boundary is sent back.
create or replace function public.cbio_bound_set(p_token text, p_body jsonb, p_base text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; cur jsonb; k text;
begin
  me := public.cbio_me(p_token);
  if me.role not in ('admin', 'sup') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if jsonb_typeof(p_body) is distinct from 'object' or jsonb_typeof(p_body->'areas') is distinct from 'array' or coalesce(p_body->>'v', '') = '' or length(p_body::text) > 400000
    then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  k := case when me.prog is null then 'bound' else 'bound:' || me.prog end;
  select body into cur from public.cbio_settings where key = k for update;
  if cur is not null and coalesce(cur->>'v', '') <> coalesce(p_base, '') then return jsonb_build_object('ok', false, 'error', 'changed', 'body', cur); end if;
  insert into public.cbio_settings(key, body) values (k, p_body || jsonb_build_object('by', me.name))
    on conflict (key) do update set body = excluded.body, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

-- The boundary: any signed-in worker. A programme's own boundary if it has one, otherwise that of the country database.
create or replace function public.cbio_bound_get(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers;
begin
  me := public.cbio_me(p_token);
  return coalesce((select body from public.cbio_settings where key = 'bound:' || me.prog), (select body from public.cbio_settings where key = 'bound'));
end $$;

revoke execute on function public.cbio_bound_set(text, jsonb, text), public.cbio_bound_get(text) from public;
grant execute on function public.cbio_bound_set(text, jsonb, text), public.cbio_bound_get(text) to anon, authenticated;

notify pgrst, 'reload schema';
