begin;
drop function if exists public.submit_day_survey(uuid, integer, text, text, text, text, boolean, integer, text);
drop function if exists public.day_survey_results(uuid);
alter table public.class_day_survey_answers drop column if exists tool_rating, drop column if exists wish;
commit;
notify pgrst, 'reload schema';
