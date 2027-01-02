-- PRAC-48 (2027-01-03 사용자 「파이썬 기초에 합쳐줘, 2배도 되게」)
-- 파이썬 기초에 붙은 코드 고치기 문제(읽고 고치기, 깨진 것 고치기, 하나 덧붙이기)도 훈련 문제처럼 중세 캐릭터 2배를 준다.
-- 표는 바꾸지 않고 practice_bank_submit 함수의 지급 줄 한 곳만 바꾼다.
--   코드 고치기를 알아보는 법: 정답 키가 「1단계인데 kind = 'output'」인 문제. 3단계 문제의 1단계는 blanks, 고르기와 단답형은 pick, fill, write라서
--   1단계 output은 코드 고치기뿐이다(scripts/sync-practice-keys.mjs, tests/practice-fix.test.mjs가 이 모양을 지킨다).
--   기본 2개(train_reward(1)) → 대표 캐릭터가 중세 왕국 캐릭터(17~32)면 4개. 다른 문제는 그대로 1배(PRAC-30).
-- 이미 받은 발자국은 건드리지 않는다(소급 없음). 함수만 바꾸므로 밤에 다른 DB 변경과 모아서 적용한다.
-- 적용한 뒤에 scripts/practice-fix/python-first.mjs의 COURSE.bonus를 true로 바꾸고 빌드를 다시 돌려야 화면 숫자가 2배로 나온다(적용 전에는 1배로 표시).
-- 나중에 파이썬 밖 과목에 코드 고치기를 넣으면 그 문제도 이 규칙에 걸린다. 그때는 이 줄에 과목 조건을 더해야 한다.
-- 되돌리기: 20270103_practice_fix_bonus.rollback.sql
begin;
do $do$
declare d text := pg_get_functiondef('public.practice_bank_submit(text, integer, jsonb)'::regprocedure);
  a text := $q$else public.train_reward(p_stage) end;$q$;
  b text := $q$else public.train_reward(p_stage) * (case when bonus and k.kind = 'output' and p_stage = 1 then 2 else 1 end) end;$q$;
begin
  if position(b in d) > 0 then raise exception '이미 적용돼 있음'; end if;
  if (length(d) - length(replace(d, a, ''))) <> length(a) then raise exception '바꿀 곳을 못 찾음'; end if;
  execute replace(d, a, b);
end $do$;
commit;
