-- CLS-80 되돌리기: 운영자 복습 풀이 함수 지우기(표는 건드리지 않는다)
begin;
drop function if exists public.ops_practice_daily(uuid);
commit;
