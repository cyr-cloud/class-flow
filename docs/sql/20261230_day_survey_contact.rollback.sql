-- CLS-122 되돌리기. 받은 이메일 · 소식 받기 답이 함께 지워진다
begin;
drop function if exists public.claim_day_survey_mail(uuid);
update public.class_day_surveys set ask_contact = false;
-- 5개짜리 submit_day_survey와 day_survey_gate는 20261229 · 20261230_class_day_open_buttons 파일의 함수를 다시 실행한 뒤 아래를 실행한다
drop function if exists public.submit_day_survey(uuid, integer, text, text, text, text, boolean);
alter table public.class_day_survey_answers drop column if exists email, drop column if exists news, drop column if exists mailed_at;
alter table public.class_day_surveys drop column if exists ask_contact;
commit;
