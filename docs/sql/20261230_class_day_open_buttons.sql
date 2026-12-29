-- CLS-118 차시마다 교안 · 가이드 공개 버튼 (2026-12-29)
-- 사용자 「강사는 수업이 끝나고나서의 자신의 교안과 가이드 공개 여부를 수업마다 버튼으로 on/off 할수있게」
-- deck_open · guide_open: 켜면 수업 링크를 받은 누구나 언제든, 끄면 수업 시간(실시간 수업 중 포함)과 설문을 보낸 사람에게만.
-- 설문을 쓰지 않는 차시도 버튼만 쓸 수 있게 시간 칸을 비울 수 있다. 줄이 없는 차시는 지금처럼 모두 공개.
-- 먼저 20261229_class_day_surveys.sql. 되돌리기: 20261230_class_day_open_buttons.rollback.sql
begin;
alter table public.class_day_surveys
  add column if not exists deck_open boolean not null default false,
  add column if not exists guide_open boolean not null default false,
  alter column guide_from drop not null, alter column guide_to drop not null,
  alter column survey_from drop not null, alter column survey_to drop not null,
  add constraint class_day_surveys_times check (not enabled or (guide_from is not null and guide_to is not null and survey_from is not null and survey_to is not null));

drop function public.day_survey_gate(uuid, text);
create function public.day_survey_gate(p_day uuid default null, p_code text default null)
returns table (day_id uuid, course_id uuid, live boolean, enabled boolean, deck_open boolean, guide_open boolean, guide_from timestamptz, guide_to timestamptz, survey_from timestamptz, survey_to timestamptz, open_lessons integer[])
language sql stable security definer set search_path = '' as $$
  select s.day_id, d.course_id,
         case when p_day is null then coalesce(d.live_code = p_code, false) else d.live_code is not null end,
         s.enabled, s.deck_open, s.guide_open, s.guide_from, s.guide_to, s.survey_from, s.survey_to, s.open_lessons
    from public.class_day_surveys s join public.class_days d on d.id = s.day_id
   where (s.enabled or not s.deck_open or not s.guide_open)
     and (s.day_id = p_day or (p_day is null and p_code is not null and (d.live_code = p_code or p_code = any(coalesce(d.past_live_codes, '{}'::text[])))))
   limit 1;
$$;
revoke all on function public.day_survey_gate(uuid, text) from public;
grant execute on function public.day_survey_gate(uuid, text) to anon, authenticated, service_role;
commit;
