-- PRAC-11 되돌리기: 함수 4개와 표 2개를 지운다. 이미 지급한 발자국(footprints kind='quiz', ref 'practice:%')은 지우지 않는다.
-- 지급한 발자국까지 거둘 때만 따로 판단해서: delete from public.footprints where kind = 'quiz' and ref like 'practice:%';
begin;
drop function if exists public.practice_bank_submit(text, integer, jsonb);
drop function if exists public.practice_bank_reveal(text, integer);
drop function if exists public.practice_bank_status();
drop function if exists public.practice_out(text);
drop table if exists public.practice_bank_progress;
drop table if exists public.practice_bank_keys;
commit;
