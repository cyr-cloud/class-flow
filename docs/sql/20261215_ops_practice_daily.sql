-- CLS-80 (2026-12-15): 과정 운영자가 맡은 과정 학생들의 날짜별 복습 문제(배움 오솔길) 풀이 개수를 본다.
-- 사용자 「각 과정 운영자들이 각 과정 학생들이 일자별로 실시간 퀴즈, 실습제출, 복습문제 얼마나 풀었는지 볼수있음 좋겠어」
-- 검토용 초안이며 자동 적용하지 않는다. 개발 DB(yuco-store-dev)에 먼저 적용. 되돌리기: 20261215_ops_practice_daily.rollback.sql
--
-- 누가 「그 과정 학생」인가: 그 과정 일자의 실시간 수업 코드(live_code · past_live_codes)로 로그인해서 들어온 회원(class_joins).
-- 무엇을 주나: 회원 · 날짜(서울)마다 푼 단계 수와 정답 본 단계 수만. 문제·답·오답 노트 내용, 계정 id, 이메일은 주지 않는다.
--   member는 과정 id와 계정 id를 섞어 가린 값이라 과정이 다르면 같은 사람도 다른 값이 된다.
--   name은 그 과정 실시간 수업에서 학생이 직접 적은 이름(class_joins.name, 가장 최근 것). 이름을 안 적었으면 계정 닉네임(profiles.display_name).
--   2026-12-15 사용자 「이렇게 되면 어느과정에 참여한 학생인지를 어떻게 알아?」(「이름 없는 회원 1」만 보임) → 닉네임으로 채운다.
-- 기간: 과정 시작일부터 종료일 7일 뒤까지(날짜가 비어 있으면 그쪽은 열어 둔다). 다른 때 푼 기록은 이 과정 화면에 안 나온다.
-- 볼 수 있는 사람: ops_courses()와 같다(관리자는 전부, 운영자는 지정된 과정만). 아니면 빈 결과.
-- practice_bank_progress.at은 「맞힌 시각」(맞히면 now로 고침) 또는 처음 기록된 시각이다.
begin;

create or replace function public.ops_practice_daily(p_course uuid)
returns table (member text, name text, day date, solved integer, revealed integer)
language sql stable security definer set search_path = '' as $$
  with course as (
    select c.id, c.starts_on, c.ends_on from public.ops_courses() c where c.id = p_course
  ), codes as (
    select d.live_code as code from public.class_days d join course on d.course_id = course.id where d.live_code is not null
    union
    select x.code from public.class_days d join course on d.course_id = course.id cross join lateral unnest(d.past_live_codes) as x(code)
  ), members as (
    select j.user_id, (array_agg(j.name order by j.last_at desc) filter (where j.name is not null))[1] as name
    from public.class_joins j join codes on codes.code = j.code
    group by j.user_id
  ), done as (
    select g.user_id, (g.at at time zone 'Asia/Seoul')::date as day, g.solved, g.revealed
    from public.practice_bank_progress g join members m on m.user_id = g.user_id
    where g.solved or g.revealed
  )
  select md5(p_course::text || ':' || m.user_id::text) as member,
    coalesce(m.name, nullif(btrim(pr.display_name), '')) as name, d.day,
    (count(*) filter (where d.solved))::integer as solved,
    (count(*) filter (where d.revealed and not d.solved))::integer as revealed
  from done d join members m on m.user_id = d.user_id cross join course
  left join public.profiles pr on pr.id = m.user_id
  where (course.starts_on is null or d.day >= course.starts_on)
    and (course.ends_on is null or d.day <= course.ends_on + 7)
  group by m.user_id, m.name, pr.display_name, d.day
  order by d.day, 2 nulls last;
$$;

revoke all on function public.ops_practice_daily(uuid) from public, anon;
grant execute on function public.ops_practice_daily(uuid) to authenticated;

commit;
