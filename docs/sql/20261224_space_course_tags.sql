-- CLS-105c 팀 채팅을 과정 운영자도 보게 (2026-12-24 강사 「운영자도 보게」)
-- 검토용 초안이며 자동 적용하지 않는다. 개발 DB(yuco-store-dev)에 먼저 적용. 되돌리기: 20261224_space_course_tags.rollback.sql
--
-- 마을 팀(classflow_teams)은 과정에 묶여 있지 않다. 그래서 「그 학생이 듣는 과정의 운영진」에게 그 학생의 팀 말을 보낸다.
-- my_course_tags(): 앱이 마을 입장권을 만들 때 부른다. 과정 번호는 앱이 풀 수 없는 값으로 바꿔 서명해 넣는다(학생이 못 바꾼다).
--   · staff: 내가 운영진인 과정 = can_view_course(CLS-102 · CLS-106 수업 채팅 기록과 같은 판정)에서 관리자 갈래만 뺀 것
--            (주강사 courses.owner_id · course_operators 보조강사 · 운영매니저). 사이트 관리자는 입장권 admin으로 따로 받는다
--   · student: 내가 수강생인 과정 = 그 과정 실시간 수업 코드(live_code · past_live_codes)로 들어온 회원(class_joins, CLS-80 · CLS-106과 같은 규칙)
--   각각 최근 30개까지.
begin;

create or replace function public.my_course_tags() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as uid),
  staff as (
    select c.id from public.courses c, me
     where me.uid is not null
       and (c.owner_id = me.uid or exists (select 1 from public.course_operators o where o.course_id = c.id and o.user_id = me.uid))
       and public.can_view_course(c.id)
     order by c.created_at desc limit 30
  ),
  codes as (
    select y.course_id, y.live_code as code from public.class_days y where y.live_code is not null
    union
    select y.course_id, z.c from public.class_days y cross join lateral unnest(coalesce(y.past_live_codes, '{}'::text[])) as z(c)
  ),
  student as (
    select k.course_id as id, max(j.last_at) as at
      from codes k join public.class_joins j on j.code = k.code, me
     where j.user_id = me.uid
     group by k.course_id
     order by at desc limit 30
  )
  select jsonb_build_object(
    'staff', coalesce((select jsonb_agg(id) from staff), '[]'::jsonb),
    'student', coalesce((select jsonb_agg(id) from student), '[]'::jsonb));
$$;

revoke all on function public.my_course_tags() from public, anon;
grant execute on function public.my_course_tags() to authenticated;

commit;
