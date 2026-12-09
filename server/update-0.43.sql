-- CBIO+ MCH Register, update for build 0.43: a phone number for each worker, used by the Contact page.
-- Run once in the Supabase SQL editor of the MCH Register's project (cbio-home-visit-register). It can be run again without harm.
-- Adds one column (cbio_workers.phone), sends it with the worker list, and adds cbio_set_phone, with which the Administrator (any worker
-- of her programme), a worker (her own number) or a CHW (her own volunteers' numbers) records a number. Families' numbers are not here:
-- they are kept on the household record (hh.ph) and travel with it.

-- Guard: stop at once if this is the CMD Register's database and not the MCH Register's.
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

alter table public.cbio_workers add column if not exists phone text;

create or replace function public.cbio_worker_json(w public.cbio_workers, with_code boolean)
returns jsonb language sql immutable as $$
  select jsonb_build_object('id', w.id, 'role', w.role, 'name', w.name, 'village', w.village, 'chwId', w.chw_id, 'cg', w.cg, 'prog', w.prog, 'supId', w.sup_id, 'facId', w.fac_id,
                            'sync', w.last_sync, 'wait', w.sync_wait, 'ph', w.phone)
         || case when with_code then jsonb_build_object('code', w.code) else '{}'::jsonb end
$$;

-- p_phone: "+" and the country code and number (the tablet checks the country's format first), or "" to remove the number.
create or replace function public.cbio_set_phone(p_token text, p_id text, p_phone text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; w public.cbio_workers; v text := nullif(trim(coalesce(p_phone, '')), '');
begin
  me := public.cbio_me(p_token);
  select * into w from public.cbio_workers where id = p_id and active;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_such_worker'); end if;
  if not (w.id = me.id
          or (me.role = 'chw' and w.role = 'chv' and w.chw_id = me.id)
          or (me.role = 'admin' and (me.prog is null or w.prog is not distinct from me.prog) and w.role <> 'admin')) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if v is not null and v !~ '^\+[0-9]{9,15}$' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  update public.cbio_workers set phone = v where id = w.id returning * into w;
  return jsonb_build_object('ok', true, 'worker', public.cbio_worker_json(w, me.role = 'admin'));
end $$;

revoke execute on function public.cbio_worker_json(public.cbio_workers, boolean) from public, anon, authenticated;
revoke execute on function public.cbio_set_phone(text, text, text) from public;
grant execute on function public.cbio_set_phone(text, text, text) to anon, authenticated;

-- Check: the column exists and the new function is in place.
select (select count(*) from information_schema.columns where table_name = 'cbio_workers' and column_name = 'phone') as phone_column,
       (select count(*) from pg_proc where proname = 'cbio_set_phone') as set_phone_function;
