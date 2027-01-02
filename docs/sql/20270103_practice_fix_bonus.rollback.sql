-- PRAC-48 되돌리기: 코드 고치기 문제의 중세 캐릭터 2배를 없앤다(1배로). 이미 받은 발자국은 건드리지 않는다.
-- 되돌린 뒤에는 scripts/practice-fix/python-first.mjs의 COURSE.bonus를 false로 바꾸고 빌드를 다시 돌린다.
begin;
do $do$
declare d text := pg_get_functiondef('public.practice_bank_submit(text, integer, jsonb)'::regprocedure);
  b text := $q$ * (case when bonus and k.kind = 'output' and p_stage = 1 then 2 else 1 end) end;$q$;
begin
  if (length(d) - length(replace(d, b, ''))) <> length(b) then raise exception '되돌릴 곳을 못 찾음'; end if;
  execute replace(d, b, $q$ end;$q$);
end $do$;
commit;
