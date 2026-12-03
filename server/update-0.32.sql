-- CBIO+ MCH Register, update for build 0.32: landmarks added by the workers.
-- Run once in the Supabase SQL editor of the cbio-home-visit-register project. It can be run again without harm.
-- A worker standing at a clinic, school, meeting site or other known place adds it to the map as a landmark (record type "lm").
-- A landmark belongs to the worker who added it. She receives her own; her CHW, the Supervisor and the Administrator also receive it.
-- Landmarks also go down: the Administrator's and a Supervisor's reach every worker of the programme, and a CHW's reach her volunteers.
-- Landmarks are left out of the de-identified export. It changes no records and adds no table: three functions are replaced.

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

create or replace function public.cbio_push(p_token text, p_records jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; r jsonb; v_cgv text; v_chw text; v_prog text; n int := 0; k int := 0; c int;
begin
  me := public.cbio_me(p_token);
  for r in select * from jsonb_array_elements(p_records) loop
    v_cgv := r->>'cgv'; v_chw := r->>'chw';
    if r->>'ty' = 'q' then   -- a QIVC: written by an administrator, a supervisor, or the CHW of the volunteer observed (never by the worker observed)
      if not (me.role in ('admin', 'sup') or (me.role = 'chw' and exists (select 1 from public.cbio_workers w where w.id = v_cgv and w.chw_id = me.id))) then k := k + 1; continue; end if;
      select coalesce(w.chw_id, w.id) into v_chw from public.cbio_workers w where w.id = v_cgv;
      if v_chw is null then k := k + 1; continue; end if;
    elsif me.role = 'sup' and r->>'ty' = 'lm' then   -- a supervisor's own landmark (build 0.32)
      if v_cgv is distinct from me.id then k := k + 1; continue; end if;
      v_chw := null;
    elsif me.role in ('sup', 'fac') then   -- a supervisor or facility staff: referrals only (follow-up, arrival, counter-referral, closing)
      if r->>'ty' is distinct from 'r' then k := k + 1; continue; end if;
      select coalesce(w.chw_id, w.id) into v_chw from public.cbio_workers w where w.id = v_cgv;
      if v_chw is null then k := k + 1; continue; end if;
    elsif me.role = 'enum' then   -- an enumerator pair: census households of its own, until the administrator gives them to a volunteer; k = KPC interview (build 0.20)
      if v_cgv is distinct from me.id or r->>'ty' not in ('hh','w','c','d','cen','k','lm') then k := k + 1; continue; end if;
      v_chw := null;
    elsif me.role = 'chv' then
      if v_cgv is distinct from me.id then k := k + 1; continue; end if;
      v_chw := me.chw_id;
    elsif me.role = 'chw' then
      if not exists (select 1 from public.cbio_workers w where w.id = v_cgv and (w.chw_id = me.id or w.id = me.id)) then k := k + 1; continue; end if;
      v_chw := me.id;
    else
      select coalesce(w.chw_id, w.id) into v_chw from public.cbio_workers w where w.id = v_cgv;
    end if;
    select w.prog into v_prog from public.cbio_workers w where w.id = v_cgv;
    if me.role in ('admin', 'sup', 'fac') and me.prog is not null and v_prog is distinct from me.prog then k := k + 1; continue; end if;
    if coalesce(r->>'id', '') = '' or r->>'ty' not in ('hh','w','c','v','r','d','cen','q','k','ks','lm') then k := k + 1; continue; end if;
    -- a landmark (build 0.32) belongs to the worker who added it: a worker sends only her own, a CHW also her volunteers' (to remove one), the administrator any
    if r->>'ty' = 'lm' and me.role not in ('admin', 'chw') and v_cgv is distinct from me.id then k := k + 1; continue; end if;
    if r->>'ty' = 'ks' and me.role <> 'admin' then k := k + 1; continue; end if;   -- only the administrator draws a KPC sample (build 0.21)
    if r->>'ty' = 'k' and me.role not in ('enum', 'admin') then k := k + 1; continue; end if;   -- only Enumerators record KPC interviews (build 0.20)
    insert into public.cbio_records as t (id, ty, cgv, chw, prog, body, u, updated_by)
    values (r->>'id', r->>'ty', v_cgv, v_chw, v_prog, r->'body', coalesce((r->>'u')::bigint, 0), me.id)
    on conflict (id) do update
      set ty = excluded.ty, cgv = excluded.cgv, chw = excluded.chw, prog = excluded.prog, body = excluded.body, u = excluded.u,
          seq = nextval('public.cbio_seq'), updated_by = excluded.updated_by, updated_at = now()
      where t.u < excluded.u and (t.ty = 'q') = (excluded.ty = 'q')
        and ((me.role = 'admin' and (me.prog is null or t.prog is not distinct from me.prog)) or (me.role = 'sup' and t.ty = 'q') or (me.role in ('sup', 'fac') and t.ty = 'r' and (me.prog is null or t.prog is not distinct from me.prog)) or t.chw = me.id or (t.cgv = me.id and t.ty <> 'q'));
    get diagnostics c = row_count;
    if c > 0 then n := n + 1; else k := k + 1; end if;
  end loop;
  return jsonb_build_object('ok', true, 'saved', n, 'skipped', k);
end $$;

create or replace function public.cbio_pull(p_token text, p_since bigint)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; out_ jsonb;
begin
  me := public.cbio_me(p_token);
  select jsonb_build_object('ok', true, 'seq', coalesce(max(q.seq), p_since), 'count', count(*),
           'records', coalesce(jsonb_agg(jsonb_build_object('ty', q.ty, 'body', q.body) order by q.seq), '[]'::jsonb))
    into out_
    from (select * from public.cbio_records t
           where t.seq > p_since
             and ((me.role = 'admin' and (me.prog is null or t.prog is not distinct from me.prog)) or (me.role = 'chw' and t.chw = me.id) or (me.role = 'chv' and t.cgv = me.id)
                  or (me.role = 'enum' and t.cgv = me.id)
                  or (t.ty = 'lm' and t.cgv = me.id)   -- a worker's own landmarks (build 0.32)
                  -- landmarks also go down: the Administrator's and a Supervisor's reach every worker of the programme, a CHW's reach her volunteers
                  or (t.ty = 'lm' and me.role in ('chw', 'chv', 'enum', 'sup') and (me.prog is null or t.prog is not distinct from me.prog)
                      and (t.cgv = me.chw_id or exists (select 1 from public.cbio_workers a where a.id = t.cgv and a.role in ('admin', 'sup'))))
                  -- a supervisor and facility staff read the programme's records, or only those of the CHWs linked to them when any are (build 0.22);
                  -- KPC interviews always reach supervisors, because that report is for the whole programme. They write only QIVCs (supervisor) and referrals.
                  or (me.role in ('sup', 'fac') and (me.prog is null or t.prog is not distinct from me.prog)
                      and (not public.cbio_scoped(me) or (me.role = 'sup' and t.ty = 'k')
                           or t.chw in (select public.cbio_my_chws(me)) or t.cgv in (select public.cbio_my_chws(me)))))
           order by t.seq limit 1000) q;
  return out_;
end $$;

create or replace function public.cbio_deid_export(p_token text, p_since bigint)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; v_salt text; out_ jsonb;
begin
  me := public.cbio_me(p_token);
  if me.role <> 'admin' or me.prog is not null then return jsonb_build_object('ok', false, 'error', 'country_admin_only'); end if;
  select body #>> '{}' into v_salt from public.cbio_settings where key = 'deid_salt';
  if v_salt is null then
    v_salt := md5(random()::text || clock_timestamp()::text) || md5(random()::text);
    insert into public.cbio_settings(key, body) values ('deid_salt', to_jsonb(v_salt));
  end if;
  select jsonb_build_object('ok', true, 'seq', coalesce(max(q.seq), p_since), 'count', count(*),
           'records', coalesce(jsonb_agg(jsonb_build_object('ty', q.ty, 'prog', q.prog, 'body', public.cbio_deid(q.body, v_salt, q.shift)) order by q.seq), '[]'::jsonb))
    into out_
    from (select t.*, (('x' || substr(md5(v_salt || coalesce(t.body->>'hhId', case when t.ty = 'hh' then t.id end,
                         (select p.body->>'hhId' from public.cbio_records p where p.id = t.body->>'subj'), t.id)), 1, 6))::bit(24)::int % 29) - 14 as shift
            from public.cbio_records t where t.seq > p_since and t.ty <> 'lm' order by t.seq limit 1000) q;   -- landmarks are named places with a location: they stay in the country database
  return out_ || jsonb_build_object(
    'programmes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'partner', partner, 'country', country)), '[]'::jsonb) from public.cbio_programmes),
    'workers', (select coalesce(jsonb_agg(jsonb_build_object('id', substr(md5(v_salt || w.id), 1, 16), 'role', w.role,
                  'chwId', case when w.chw_id is null then null else substr(md5(v_salt || w.chw_id), 1, 16) end, 'cg', w.cg, 'prog', w.prog)), '[]'::jsonb)
                  from public.cbio_workers w where w.role <> 'admin' and w.active));
end $$;

-- Check: the three functions now know the landmark type.
select proname, position('lm' in prosrc) > 0 as knows_landmarks from pg_proc where proname in ('cbio_push', 'cbio_pull', 'cbio_deid_export') order by 1;
