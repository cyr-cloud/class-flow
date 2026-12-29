-- CLS-122 사후 설문에 이메일과 소식 받기, 보낸 사람에게 안내 메일 (2026-12-30)
-- 사용자 「둘 다 넣어 줘」 「설문 제출하면 이메일로 기존처럼 가는거맞지?」
-- ask_contact를 켠 차시에서만 이메일(필수)과 소식 받기(필수)를 받는다. 기본은 끔 — 다른 수업은 지금처럼 연락처를 받지 않는다
-- mailed_at: 안내 메일을 한 답에 한 번만 보낸다. claim_day_survey_mail은 앱 서버(service_role)만 부른다
-- 먼저 20261230_class_day_open_buttons.sql. 되돌리기: 20261230_day_survey_contact.rollback.sql
begin;
alter table public.class_day_surveys add column if not exists ask_contact boolean not null default false;
alter table public.class_day_survey_answers
  add column if not exists email text check (char_length(email) between 3 and 254),
  add column if not exists news boolean,
  add column if not exists mailed_at timestamptz;

drop function public.day_survey_gate(uuid, text);
create function public.day_survey_gate(p_day uuid default null, p_code text default null)
returns table (day_id uuid, course_id uuid, live boolean, enabled boolean, deck_open boolean, guide_open boolean, guide_from timestamptz, guide_to timestamptz, survey_from timestamptz, survey_to timestamptz, open_lessons integer[], ask_contact boolean)
language sql stable security definer set search_path = '' as $$
  select s.day_id, d.course_id,
         case when p_day is null then coalesce(d.live_code = p_code, false) else d.live_code is not null end,
         s.enabled, s.deck_open, s.guide_open, s.guide_from, s.guide_to, s.survey_from, s.survey_to, s.open_lessons, s.ask_contact
    from public.class_day_surveys s join public.class_days d on d.id = s.day_id
   where (s.enabled or not s.deck_open or not s.guide_open)
     and (s.day_id = p_day or (p_day is null and p_code is not null and (d.live_code = p_code or p_code = any(coalesce(d.past_live_codes, '{}'::text[])))))
   limit 1;
$$;

create or replace function public.submit_day_survey(p_day uuid, p_rating integer, p_helpful text, p_improve text, p_next text, p_email text, p_news boolean)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid; contact boolean; mail text := lower(btrim(coalesce(p_email, '')));
begin
  select s.ask_contact into contact from public.class_day_surveys s where s.day_id = p_day and s.enabled and now() >= s.survey_from and now() < s.survey_to;
  if contact is null then return null; end if;
  if contact and (p_news is null or mail !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$') then return null; end if;
  if (select count(*) from public.class_day_survey_answers a where a.day_id = p_day) >= 1000 then return null; end if;
  insert into public.class_day_survey_answers (day_id, rating, helpful, improve, next_topic, email, news)
    values (p_day, p_rating, btrim(p_helpful), btrim(coalesce(p_improve, '')), btrim(coalesce(p_next, '')),
            case when contact then mail end, case when contact then p_news end) returning id into new_id;
  return new_id;
end;
$$;
-- 예전 앱이 부르던 이름: 연락처 없는 설문만 받는다
create or replace function public.submit_day_survey(p_day uuid, p_rating integer, p_helpful text, p_improve text, p_next text)
returns uuid language sql security definer set search_path = '' as $$
  select public.submit_day_survey(p_day, p_rating, p_helpful, p_improve, p_next, null::text, null::boolean);
$$;

create or replace function public.claim_day_survey_mail(p_answer uuid)
returns table (email text, news boolean, day_id uuid, day date, title text, slug text, access_key text)
language sql security definer set search_path = '' as $$
  with hit as (
    update public.class_day_survey_answers a set mailed_at = now()
     where a.id = p_answer and a.email is not null and a.mailed_at is null and a.created_at > now() - interval '1 day'
    returning a.email, a.news, a.day_id)
  select hit.email, hit.news, d.id, d.day, d.title, c.slug, c.access_key::text
    from hit join public.class_days d on d.id = hit.day_id join public.courses c on c.id = d.course_id;
$$;

revoke all on function public.day_survey_gate(uuid, text), public.submit_day_survey(uuid, integer, text, text, text, text, boolean), public.submit_day_survey(uuid, integer, text, text, text), public.claim_day_survey_mail(uuid) from public, anon, authenticated;
grant execute on function public.day_survey_gate(uuid, text), public.submit_day_survey(uuid, integer, text, text, text, text, boolean), public.submit_day_survey(uuid, integer, text, text, text) to anon, authenticated, service_role;
grant execute on function public.claim_day_survey_mail(uuid) to service_role;
commit;
notify pgrst, 'reload schema';
select column_name from information_schema.columns where table_name in ('courses','class_days') and column_name in ('access_key','slug','day','title') order by 1;
