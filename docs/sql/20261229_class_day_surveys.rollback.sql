-- CLS-117 되돌리기. 받은 설문 답도 지워진다 — 먼저 내려받는다
begin;
drop function if exists public.submit_day_survey(uuid, integer, text, text, text);
drop function if exists public.day_survey_gate(uuid, text);
drop table if exists public.class_day_survey_answers;
drop table if exists public.class_day_surveys;
commit;
