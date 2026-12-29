-- CLS-118 되돌리기. 설문 없이 버튼만 쓴 줄(시간 칸이 빈 줄)은 지워지고 그 차시는 모두 공개로 돌아간다.
-- 실행한 뒤 20261229_class_day_surveys.sql의 day_survey_gate 부분을 다시 실행한다.
begin;
drop function if exists public.day_survey_gate(uuid, text);
delete from public.class_day_surveys where guide_from is null or guide_to is null or survey_from is null or survey_to is null;
alter table public.class_day_surveys
  drop constraint if exists class_day_surveys_times, drop column if exists deck_open, drop column if exists guide_open,
  alter column guide_from set not null, alter column guide_to set not null, alter column survey_from set not null, alter column survey_to set not null;
commit;
