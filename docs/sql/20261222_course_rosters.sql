-- CLS-101 강사 수업 페이지 「학생 정보」 탭 (2026-12-22)
-- 수업마다 학생 명단 · 조 · 배경을 마크다운(표)으로 한 장 적어 둔다. 강사(주인) · 관리자만 읽고 쓴다.
-- 학생 조회 함수(days_for_viewer · blocks_for_viewer)는 이 표를 읽지 않는다. 수업을 지우면 같이 지워진다.
create table if not exists public.course_rosters (
  course_id uuid primary key references public.courses(id) on delete cascade,
  body_md text not null default '' check (char_length(body_md) <= 30000),
  updated_at timestamptz not null default now()
);
drop trigger if exists course_roster_updated on public.course_rosters;
create trigger course_roster_updated before update on public.course_rosters for each row execute function public.touch_updated_at();

alter table public.course_rosters enable row level security;
revoke all on public.course_rosters from anon, authenticated;
grant select, insert, update, delete on public.course_rosters to authenticated;
grant all on public.course_rosters to service_role;

drop policy if exists course_rosters_manage on public.course_rosters;
create policy course_rosters_manage on public.course_rosters for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
