-- CLS-148 되돌리기. 저장한 레크레이션 설정도 지워진다
begin;
drop table if exists public.class_day_recreations;
commit;
notify pgrst, 'reload schema';
