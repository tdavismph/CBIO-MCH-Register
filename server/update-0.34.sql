-- CBIO+ MCH Register, update for build 0.34: when each worker's tablet last connected.
-- Run once in the Supabase SQL editor of the cbio-home-visit-register project. It can be run again without harm.
-- After a tablet has sent its records, it calls cbio_synced; the server keeps the time and the number of changes
-- still waiting on that tablet, and gives both out with the list of workers. The Administrator, Supervisors and CHWs
-- then see how old each worker's data is.
-- It changes no records: two columns are added to cbio_workers, one function is replaced and one is added.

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

alter table public.cbio_workers add column if not exists last_sync timestamptz;
alter table public.cbio_workers add column if not exists sync_wait int;

create or replace function public.cbio_worker_json(w public.cbio_workers, with_code boolean)
returns jsonb language sql immutable as $$
  select jsonb_build_object('id', w.id, 'role', w.role, 'name', w.name, 'village', w.village, 'chwId', w.chw_id, 'cg', w.cg, 'prog', w.prog, 'supId', w.sup_id, 'facId', w.fac_id,
                            'sync', w.last_sync, 'wait', w.sync_wait)
         || case when with_code then jsonb_build_object('code', w.code) else '{}'::jsonb end
$$;

-- When a worker's tablet last connected (build 0.34): the tablet calls this after it has sent its records.
create or replace function public.cbio_synced(p_token text, p_waiting int)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers;
begin
  me := public.cbio_me(p_token);
  update public.cbio_workers set last_sync = now(), sync_wait = greatest(coalesce(p_waiting, 0), 0) where id = me.id;
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.cbio_worker_json(public.cbio_workers, boolean) from public, anon, authenticated;
revoke execute on function public.cbio_synced(text, int) from public;
grant execute on function public.cbio_synced(text, int) to anon, authenticated;
