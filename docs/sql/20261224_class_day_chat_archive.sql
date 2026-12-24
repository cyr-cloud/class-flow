-- CLS-106 수업 채팅 기록 (2026-12-24)
-- 사용자(강사 전달) 「수업할때 실시간 채팅은 운영자분이 자기도 볼수있게 해달라고 하심 / 기록 남겨두고 참여못했을때 나중에 아카이빙해볼수있게」
-- 검토용 초안이며 자동 적용하지 않는다. 개발 DB(yuco-store-dev)에 먼저 적용. 되돌리기: 20261224_class_day_chat_archive.rollback.sql
--
-- 채팅 글 자체는 마을 서버 DB(chat_messages, 1년 보관)에 이미 남는다. 여기서는 「누가 그 차시 채팅을 읽어도 되나」만 정한다.
-- · class_days.chat_public: 차시마다 「학생에게 채팅 기록 공개」(기본 끔). 바꾸는 것은 기존 class_days 쓰기 정책(can_manage_course = 주강사 · 관리자)
-- · day_chat_access(p_day): 읽어도 되면 그 차시의 실시간 수업 코드(live_code + past_live_codes)를 준다. 안 되면 아무 줄도 없다.
--     - 주강사 · 관리자 · 그 과정 운영자(보조강사 · 운영매니저) = can_view_course
--     - 학생: 공개를 켠 · 숨기지 않은 차시이고, 그 과정의 실시간 수업 코드로 로그인해 들어온 회원(class_joins, CLS-80과 같은 규칙)
--   앱 서버는 이 함수가 코드를 준 경우에만 비밀값으로 마을 서버 /transcript를 부른다. 화면 숨김이 아니라 서버에서 막는다.
begin;

alter table public.class_days add column if not exists chat_public boolean not null default false;

create or replace function public.day_chat_access(p_day uuid)
returns table (code text, live boolean, staff boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  d record;
  is_staff boolean;
  course_codes text[];
begin
  select x.id, x.course_id, x.live_code, coalesce(x.past_live_codes, '{}'::text[]) as past, x.chat_public, x.visible
    into d from public.class_days x where x.id = p_day;
  if d.id is null or (select auth.uid()) is null then return; end if;
  is_staff := public.can_view_course(d.course_id);
  if not is_staff then
    if not (d.chat_public and d.visible) then return; end if;
    select array_agg(distinct c) into course_codes from (
      select y.live_code as c from public.class_days y where y.course_id = d.course_id and y.live_code is not null
      union
      select z.c from public.class_days y cross join lateral unnest(y.past_live_codes) as z(c) where y.course_id = d.course_id
    ) s;
    if not exists (select 1 from public.class_joins j where j.user_id = (select auth.uid()) and j.code = any(coalesce(course_codes, '{}'::text[]))) then return; end if;
  end if;
  return query
    select u.c, coalesce(u.c = d.live_code, false), is_staff
      from (select d.live_code as c, 2147483647::bigint as ord where d.live_code is not null
            union all
            select p.c, p.n from unnest(d.past) with ordinality as p(c, n)) u
     group by u.c
     order by min(u.ord); -- 옛 수업부터, 지금 붙은 수업이 끝
end;
$$;

revoke all on function public.day_chat_access(uuid) from public, anon;
grant execute on function public.day_chat_access(uuid) to authenticated, service_role;

commit;
