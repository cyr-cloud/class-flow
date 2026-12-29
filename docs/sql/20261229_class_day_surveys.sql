-- CLS-117 차시 사후 설문과 자료 잠금 (2026-12-29)
-- 사용자 「수업시간에만 쓸수있게 하고 사후설문을 바로 이 사이트에서 진행하게 한후 참가한 사람만 가이드 열어주는거」 「앞으로는 전부다 여기서 할거야」
-- 설문을 켠 차시만 해당한다(줄이 없거나 enabled=false면 지금처럼 그대로 열린다).
-- · 자료(교안 · 가이드 · 추가 자료)는 guide_from~guide_to 와 실시간 수업 중에 열리고, 그 밖에는 설문을 보낸 사람에게만 앱 서버가 보여 준다
-- · open_lessons: 늘 열어 두는 실습 번호(미리 해 오는 가이드)
-- · 답에는 이름 · 이메일 · 계정을 받지 않는다. 읽기는 can_manage_course(주강사 · 관리자)만
-- 되돌리기: 20261229_class_day_surveys.rollback.sql
begin;

create table if not exists public.class_day_surveys (
  day_id uuid primary key references public.class_days(id) on delete cascade,
  enabled boolean not null default true,
  guide_from timestamptz not null,
  guide_to timestamptz not null,
  survey_from timestamptz not null,
  survey_to timestamptz not null,
  open_lessons integer[] not null default '{}' check (cardinality(open_lessons) <= 50),
  updated_at timestamptz not null default now(),
  check (guide_from < guide_to and survey_from <= guide_to and survey_from < survey_to)
);
drop trigger if exists class_day_survey_updated on public.class_day_surveys;
create trigger class_day_survey_updated before update on public.class_day_surveys for each row execute function public.touch_updated_at();

create table if not exists public.class_day_survey_answers (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.class_days(id) on delete cascade,
  created_at timestamptz not null default now(),
  rating smallint not null check (rating between 1 and 10),
  helpful text not null check (char_length(helpful) between 1 and 1000),
  improve text not null default '' check (char_length(improve) <= 1000),
  next_topic text not null default '' check (char_length(next_topic) <= 1000)
);
create index if not exists class_day_survey_answers_day on public.class_day_survey_answers (day_id, created_at);

alter table public.class_day_surveys enable row level security;
alter table public.class_day_survey_answers enable row level security;
revoke all on public.class_day_surveys, public.class_day_survey_answers from anon, authenticated;
grant select, insert, update, delete on public.class_day_surveys to authenticated;
grant select on public.class_day_survey_answers to authenticated;
grant all on public.class_day_surveys, public.class_day_survey_answers to service_role;

drop policy if exists class_day_surveys_manage on public.class_day_surveys;
create policy class_day_surveys_manage on public.class_day_surveys for all to authenticated
  using (exists (select 1 from public.class_days d where d.id = day_id and public.can_manage_course(d.course_id)))
  with check (exists (select 1 from public.class_days d where d.id = day_id and public.can_manage_course(d.course_id)));
drop policy if exists class_day_survey_answers_read on public.class_day_survey_answers;
create policy class_day_survey_answers_read on public.class_day_survey_answers for select to authenticated
  using (exists (select 1 from public.class_days d where d.id = day_id and public.can_manage_course(d.course_id)));

-- 잠글지 판단하는 데 필요한 시간표만 준다(답은 주지 않는다). 차시 id 또는 실시간 수업 코드로 찾는다
create or replace function public.day_survey_gate(p_day uuid default null, p_code text default null)
returns table (day_id uuid, course_id uuid, live boolean, guide_from timestamptz, guide_to timestamptz, survey_from timestamptz, survey_to timestamptz, open_lessons integer[])
language sql stable security definer set search_path = '' as $$
  select s.day_id, d.course_id,
         case when p_day is null then coalesce(d.live_code = p_code, false) else d.live_code is not null end,
         s.guide_from, s.guide_to, s.survey_from, s.survey_to, s.open_lessons
    from public.class_day_surveys s join public.class_days d on d.id = s.day_id
   where s.enabled
     and (s.day_id = p_day or (p_day is null and p_code is not null and (d.live_code = p_code or p_code = any(coalesce(d.past_live_codes, '{}'::text[])))))
   limit 1;
$$;

-- 설문 보내기. 받는 기간과 한 차시 1000건 한도는 여기서 본다. 보낸 답의 번호를 돌려준다(앱 서버가 서명해 자료를 연다)
create or replace function public.submit_day_survey(p_day uuid, p_rating integer, p_helpful text, p_improve text, p_next text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if not exists (select 1 from public.class_day_surveys s where s.day_id = p_day and s.enabled and now() >= s.survey_from and now() < s.survey_to) then return null; end if;
  if (select count(*) from public.class_day_survey_answers a where a.day_id = p_day) >= 1000 then return null; end if;
  insert into public.class_day_survey_answers (day_id, rating, helpful, improve, next_topic)
    values (p_day, p_rating, btrim(p_helpful), btrim(coalesce(p_improve, '')), btrim(coalesce(p_next, ''))) returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.day_survey_gate(uuid, text), public.submit_day_survey(uuid, integer, text, text, text) from public;
grant execute on function public.day_survey_gate(uuid, text), public.submit_day_survey(uuid, integer, text, text, text) to anon, authenticated, service_role;

commit;
