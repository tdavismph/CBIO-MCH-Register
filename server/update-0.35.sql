-- CBIO+ MCH Register: update for build 0.35.
-- Run once in the Supabase SQL editor, after update-0.34.sql. It can be run again without harm.
-- It lets tablets send the new record type 'gm': a Care Group meeting recorded by a CHW, or a volunteer's monthly group session,
-- each with its attendance. Nothing else changes. Until it is run, meetings stay on the tablet that recorded them.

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
    if coalesce(r->>'id', '') = '' or r->>'ty' not in ('hh','w','c','v','r','d','cen','q','k','ks','lm','gm') then k := k + 1; continue; end if;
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
grant execute on function public.cbio_push(text, jsonb) to anon, authenticated;
