-- CBIO+ MCH Register, update for build 0.28: a Translator role, and translations kept on the server.
-- Run once in the Supabase SQL editor of the cbio-home-visit-register project. It can be run again without harm.
-- A Translator (a new kind of worker) or an Administrator corrects Kiswahili and writes other languages on the Translations tab:
-- the buttons, menus and forms, and the counselling pages. The lines are kept on the server and reach every tablet at its next sync.
-- A Translator receives no household, person, visit, referral or survey record.
-- It changes no records and adds no table.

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

-- 1. The new role.
alter table public.cbio_workers drop constraint if exists cbio_workers_role_check;
alter table public.cbio_workers add constraint cbio_workers_role_check check (role in ('admin','chw','chv','sup','fac','enum','tr'));

-- 2. An Administrator may add a Translator. The function that adds a worker is changed in two places only: its list of roles,
--    and the list of roles that belong to a programme without a Care Group.
do $add$
declare d text; a1 text := $q$('chw', 'chv', 'admin', 'sup', 'fac', 'enum')$q$; b1 text := $q$('chw', 'chv', 'admin', 'sup', 'fac', 'enum', 'tr')$q$;
  a2 text := $q$elsif v_role in ('sup', 'fac', 'enum') then$q$; b2 text := $q$elsif v_role in ('sup', 'fac', 'enum', 'tr') then$q$;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'cbio_save_worker';
  if d is null then raise exception 'cbio_save_worker was not found. Run setup.sql first.'; end if;
  if position(b1 in d) = 0 or position(b2 in d) = 0 then
    if (position(a1 in d) = 0 and position(b1 in d) = 0) or (position(a2 in d) = 0 and position(b2 in d) = 0) then raise exception 'cbio_save_worker does not have the expected lists of roles. Nothing was changed. Run the latest setup.sql first.'; end if;
    execute replace(replace(d, a1, b1), a2, b2);
  end if;
end $add$;

-- ---------- translations (build 0.28)
-- What a Translator has entered: other languages for the buttons, menus and forms, and for the counselling pages. Kept in a settings
-- row: 'tr' for the country database, or 'tr:<programme>' for a programme:
--   {"v": version, "langs": {"sw": {"name": .., "onu": true, "onp": false, "rev": false, "d": {"English line": ["text", "who", "date"]}}}}
-- A tablet sends only the lines that changed, and the server puts them into the row, so two Translators working on different lines
-- or languages do not overwrite each other. An empty line removes the entry, which brings back the text built into the Register.
-- Only an Administrator or a Translator may change it. It holds no information about any person or household.
create or replace function public.cbio_tr_set(p_token text, p_lang text, p_lines jsonb, p_flags jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers; cur jsonb; lg jsonb; d jsonb; k text; key_ text; val jsonb; f text; today text := to_char(now(), 'YYYY-MM-DD');
begin
  me := public.cbio_me(p_token);
  if me.role not in ('admin', 'tr') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  p_lines := coalesce(p_lines, '{}'::jsonb); p_flags := coalesce(p_flags, '{}'::jsonb);
  if coalesce(p_lang, '') !~ '^[a-z_]{2,16}$' or p_lang = 'en' or jsonb_typeof(p_lines) <> 'object' or jsonb_typeof(p_flags) <> 'object' or length(p_lines::text) > 300000
    then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  key_ := case when me.prog is null then 'tr' else 'tr:' || me.prog end;
  select body into cur from public.cbio_settings where key = key_ for update;
  cur := coalesce(cur, '{"langs":{}}'::jsonb);
  if jsonb_typeof(cur->'langs') is distinct from 'object' then cur := cur || '{"langs":{}}'::jsonb; end if;
  lg := coalesce(cur->'langs'->p_lang, '{}'::jsonb);
  d := case when jsonb_typeof(lg->'d') = 'object' then lg->'d' else '{}'::jsonb end;
  for k, val in select * from jsonb_each(p_lines) loop
    if length(k) > 2000 then continue; end if;
    if jsonb_typeof(val) <> 'string' or btrim(val #>> '{}') = '' then d := d - k;
    else d := d || jsonb_build_object(k, jsonb_build_array(left(btrim(val #>> '{}'), 2000), me.name, today)); end if;
  end loop;
  lg := lg || jsonb_build_object('d', d);
  foreach f in array array['onu', 'onp'] loop
    if jsonb_typeof(p_flags->f) = 'boolean' then lg := lg || jsonb_build_object(f, p_flags->f); end if;
  end loop;
  if jsonb_typeof(p_flags->'rev') = 'boolean' then lg := lg || jsonb_build_object('rev', p_flags->'rev', 'revby', me.name, 'revat', today); end if;
  if jsonb_typeof(p_flags->'name') = 'string' and btrim(p_flags->>'name') <> '' then lg := lg || jsonb_build_object('name', left(btrim(p_flags->>'name'), 40)); end if;
  cur := jsonb_set(cur, array['langs', p_lang], lg, true) || jsonb_build_object('v', (extract(epoch from clock_timestamp()) * 1000)::bigint::text, 'by', me.name);
  if length(cur::text) > 3000000 then return jsonb_build_object('ok', false, 'error', 'too_large'); end if;
  insert into public.cbio_settings(key, body) values (key_, cur) on conflict (key) do update set body = excluded.body, updated_at = now();
  return jsonb_build_object('ok', true, 'body', cur);
end $$;

-- The translations: any signed-in worker. A programme's own if it has any, otherwise those of the country database.
create or replace function public.cbio_tr_get(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.cbio_workers;
begin
  me := public.cbio_me(p_token);
  return coalesce((select body from public.cbio_settings where key = 'tr:' || me.prog), (select body from public.cbio_settings where key = 'tr'));
end $$;

revoke execute on function public.cbio_tr_set(text, text, jsonb, jsonb), public.cbio_tr_get(text) from public;
grant execute on function public.cbio_tr_set(text, text, jsonb, jsonb), public.cbio_tr_get(text) to anon, authenticated;

notify pgrst, 'reload schema';
