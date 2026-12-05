-- CBIO+ MCH Register, update for build 0.37: consent, and "no more visits".
-- Run once in the Supabase SQL editor of the MCH Register's project (cbio-home-visit-register). It can be run again without harm.
-- Each household record carries its consent lines (con) and a short status (cs). When cs.w is true the family declined or asked for
-- visits to stop. From then on the volunteer and the CHW receive only the household's name, place and consent lines, and none of its
-- women, children, visits, deaths or referrals, except a referral that is still open. The Supervisor, the facility and the
-- Administrator still receive everything, so reports cover everyone. When visits resume, the records are sent again.
-- It adds no table and changes no records: two functions are replaced.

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

create or replace function public.cbio_push(p_token text, p_records jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; r jsonb; v_cgv text; v_chw text; v_prog text; ob jsonb; n int := 0; k int := 0; c int;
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
    if coalesce(r->>'id', '') = '' or r->>'ty' not in ('hh','w','c','v','r','d','cen','q','k','ks','lm','gm') then k := k + 1; continue; end if;
    -- a landmark (build 0.32) belongs to the worker who added it: a worker sends only her own, a CHW also her volunteers' (to remove one), the administrator any
    if r->>'ty' = 'lm' and me.role not in ('admin', 'chw') and v_cgv is distinct from me.id then k := k + 1; continue; end if;
    if r->>'ty' = 'ks' and me.role <> 'admin' then k := k + 1; continue; end if;   -- only the administrator draws a KPC sample (build 0.21)
    if r->>'ty' = 'k' and me.role not in ('enum', 'admin') then k := k + 1; continue; end if;   -- only Enumerators record KPC interviews (build 0.20)
    -- build 0.37: consent. A household record in reduced form (wh) comes from a tablet that holds only the name, the place and the consent lines.
    -- Only its consent lines are taken; everything else already stored is kept. Such a record never creates a household.
    ob := null;
    if r->>'ty' = 'hh' then select t.body into ob from public.cbio_records t where t.id = r->>'id' and t.ty = 'hh'; end if;
    if r->>'ty' = 'hh' and coalesce(r->'body'->>'wh', '') = 'true' then
      update public.cbio_records t
         set body = t.body || jsonb_strip_nulls(jsonb_build_object('con', r->'body'->'con', 'cs', r->'body'->'cs', 'u', r->'body'->'u')), u = coalesce((r->>'u')::bigint, 0),
             seq = nextval('public.cbio_seq'), updated_by = me.id, updated_at = now()
       where t.id = r->>'id' and t.ty = 'hh' and t.u < coalesce((r->>'u')::bigint, 0)
         and ((me.role = 'admin' and (me.prog is null or t.prog is not distinct from me.prog)) or t.chw = me.id or t.cgv = me.id);
    else
      insert into public.cbio_records as t (id, ty, cgv, chw, prog, body, u, updated_by)
      values (r->>'id', r->>'ty', v_cgv, v_chw, v_prog, r->'body', coalesce((r->>'u')::bigint, 0), me.id)
      on conflict (id) do update
        set ty = excluded.ty, cgv = excluded.cgv, chw = excluded.chw, prog = excluded.prog, body = excluded.body, u = excluded.u,
            seq = nextval('public.cbio_seq'), updated_by = excluded.updated_by, updated_at = now()
        where t.u < excluded.u and (t.ty = 'q') = (excluded.ty = 'q')
          and ((me.role = 'admin' and (me.prog is null or t.prog is not distinct from me.prog)) or (me.role = 'sup' and t.ty = 'q') or (me.role in ('sup', 'fac') and t.ty = 'r' and (me.prog is null or t.prog is not distinct from me.prog)) or t.chw = me.id or (t.cgv = me.id and t.ty <> 'q'));
    end if;
    get diagnostics c = row_count;
    if c > 0 then n := n + 1; else k := k + 1; end if;
    -- when visits resume, the household's women, children, visits and referrals are sent again to the volunteer and the CHW
    if c > 0 and r->>'ty' = 'hh' and coalesce(ob->'cs'->>'w', '') = 'true' and coalesce(r->'body'->'cs'->>'w', '') <> 'true' then
      update public.cbio_records set seq = nextval('public.cbio_seq') where ty in ('w', 'c', 'v', 'r', 'd', 'cen') and body->>'hhId' = r->>'id';
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'saved', n, 'skipped', k);
end $$;

create or replace function public.cbio_pull(p_token text, p_since bigint)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; out_ jsonb;
begin
  me := public.cbio_me(p_token);
  select jsonb_build_object('ok', true, 'seq', coalesce(max(q.seq), p_since), 'count', count(*),
           'records', coalesce(jsonb_agg(jsonb_build_object('ty', q.ty, 'body',
             -- build 0.37: a volunteer and a CHW receive a household that declined or stopped visits as its name, place and consent lines only
             case when q.ty = 'hh' and me.role in ('chv', 'chw') and coalesce(q.body->'cs'->>'w', '') = 'true'
                  then jsonb_strip_nulls(jsonb_build_object('id', q.body->'id', 'chvId', q.body->'chvId', 'village', q.body->'village', 'head', q.body->'head', 'cen', q.body->'cen', 'ng', q.body->'ng',
                         'pend', q.body->'pend', 'gone', q.body->'gone', 'u', q.body->'u', 'con', q.body->'con', 'cs', q.body->'cs', 'wh', true))
                  else q.body end) order by q.seq), '[]'::jsonb))
    into out_
    from (select * from public.cbio_records t
           where t.seq > p_since
             -- build 0.37: the women, children, visits, deaths and referrals of such a household are not sent to a volunteer or a CHW,
             -- except a referral that is still open, which is still followed up
             and not (me.role in ('chv', 'chw') and t.ty in ('w', 'c', 'v', 'r', 'd', 'cen')
                      and exists (select 1 from public.cbio_records hh where hh.ty = 'hh' and hh.id = t.body->>'hhId' and coalesce(hh.body->'cs'->>'w', '') = 'true')
                      and not (t.ty = 'r' and t.body->>'st' = 'open'))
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
grant execute on function public.cbio_push(text, jsonb) to anon, authenticated;
grant execute on function public.cbio_pull(text, bigint) to anon, authenticated;

-- Check: the two functions now know the consent status.
select proname, position('cs' in prosrc) > 0 as knows_consent from pg_proc where proname in ('cbio_push', 'cbio_pull') order by 1;
