begin;
update public.practice_bank_keys set kind = 'fill' where kind = 'write';
do $do$ begin execute replace(pg_get_functiondef('public.practice_bank_submit(text, integer, jsonb)'::regprocedure), $q$when k.kind = 'write' then 2 $q$, ''); end $do$;
commit;
