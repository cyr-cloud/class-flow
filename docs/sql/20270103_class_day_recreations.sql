-- CLS-148 차시마다 레크레이션 설정 (2027-01-03)
-- 사용자 「매일 1교시마다 오피스에서 팀게임을 하고 콘텐츠를 하나씩 가이드해줄려고」 「강사 과정 세팅 페이지에 각 일자별로 추가할수있게」
-- · 정답과 주제가 들어 있어 학생에게는 읽기 권한을 주지 않는다. 진행 중인 판과 학생 답은 이 표가 아니라 live_kv(play:)에 잠깐만 둔다
-- 되돌리기: 20270103_class_day_recreations.rollback.sql
begin;
create table public.class_day_recreations (
  day_id uuid primary key references public.class_days(id) on delete cascade,
  plan jsonb not null check (jsonb_typeof(plan) = 'object' and pg_column_size(plan) <= 60000),
  updated_at timestamptz not null default now()
);
create trigger class_day_recreations_updated before update on public.class_day_recreations for each row execute function public.touch_updated_at();
alter table public.class_day_recreations enable row level security;
revoke all on public.class_day_recreations from anon, authenticated;
grant select, insert, update, delete on public.class_day_recreations to authenticated;
grant all on public.class_day_recreations to service_role;
create policy class_day_recreations_manage on public.class_day_recreations for all to authenticated
  using (exists (select 1 from public.class_days d where d.id = day_id and public.can_manage_course(d.course_id)))
  with check (exists (select 1 from public.class_days d where d.id = day_id and public.can_manage_course(d.course_id)));
commit;
notify pgrst, 'reload schema';
