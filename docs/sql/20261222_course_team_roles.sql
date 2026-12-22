-- CLS-102 수업 팀(주강사 · 보조강사 · 운영매니저) (2026-12-22)
-- 사용자 「각 강의마다 운영자 추가할 수 있게 운영자 탭」 · 「운영자도 볼 수 있게, 어떤 역할로 참가하고 있는지 확실히 —
--        나는 주강사, 김정은 강사님은 보조강사, 나머지는 운영매니저」 · 운영자는 「보기만」 · 수업 정보 · 학생 정보도 「둘 다 공유」.
-- · course_operators에 역할(assistant 보조강사 | manager 운영매니저)을 붙인다. 주강사 = courses.owner_id
-- · 주강사(그리고 관리자)가 메일로 팀원을 넣고 뺀다 — course_* 함수(can_manage_course 검사). 관리자 화면의 admin_* 함수는 그대로
-- · 팀원은 그 과정의 차시 · 수업 홈 칸 · 수업 정보(과정 메모) · 학생 정보를 읽기만 한다(쓰기 정책은 그대로 can_manage_course)
-- · 수업 참여 현황(ops_*)은 주강사도 본다
begin;

alter table public.course_operators add column if not exists role text not null default 'manager';
alter table public.course_operators drop constraint if exists course_operators_role_check;
alter table public.course_operators add constraint course_operators_role_check check (role in ('assistant', 'manager'));

-- 과정을 볼 수 있나: 관리 권한(관리자 · 주강사) 또는 팀원
create or replace function public.can_view_course(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_manage_course(target)
      or exists (select 1 from public.course_operators o where o.course_id = target and o.user_id = (select auth.uid()));
$$;
revoke all on function public.can_view_course(uuid) from public, anon;
grant execute on function public.can_view_course(uuid) to authenticated, service_role;

-- 이 과정에서 내 역할: owner(주강사) | assistant(보조강사) | manager(운영매니저) | admin(관리자로만 보는 중) | null
create or replace function public.my_course_role(p_course uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select 'owner' from public.courses c where c.id = p_course and c.owner_id = (select auth.uid())),
    (select o.role from public.course_operators o where o.course_id = p_course and o.user_id = (select auth.uid())),
    case when public.has_role('admin') and exists (select 1 from public.courses c where c.id = p_course) then 'admin' end
  );
$$;
revoke all on function public.my_course_role(uuid) from public, anon;
grant execute on function public.my_course_role(uuid) to authenticated, service_role;

-- 팀원 읽기 정책 (쓰기는 기존 *_manage 정책 = can_manage_course 그대로)
drop policy if exists courses_team_read on public.courses;
create policy courses_team_read on public.courses for select to authenticated
  using (exists (select 1 from public.course_operators o where o.course_id = id and o.user_id = (select auth.uid())));
drop policy if exists class_days_team_read on public.class_days;
create policy class_days_team_read on public.class_days for select to authenticated using (public.can_view_course(course_id));
drop policy if exists course_blocks_team_read on public.course_blocks;
create policy course_blocks_team_read on public.course_blocks for select to authenticated using (public.can_view_course(course_id));
drop policy if exists course_notes_team_read on public.course_notes;
create policy course_notes_team_read on public.course_notes for select to authenticated using (day_id is null and public.can_view_course(course_id));
drop policy if exists course_rosters_team_read on public.course_rosters;
create policy course_rosters_team_read on public.course_rosters for select to authenticated using (public.can_view_course(course_id));

-- 팀 목록(주강사 포함): 팀원끼리는 이름 · 역할만, 메일은 주강사 · 관리자에게만
create or replace function public.course_team(p_course uuid)
returns table (user_id uuid, nickname text, email text, role text, added_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare manage boolean := public.can_manage_course(p_course);
begin
  if not public.can_view_course(p_course) then raise exception '이 수업의 팀원만 볼 수 있어요.' using errcode = '42501'; end if;
  return query
    select t.user_id, t.nickname, t.email, t.role, t.added_at from (
      select c.owner_id as user_id, p.display_name as nickname, case when manage then u.email::text end as email,
             'owner'::text as role, c.created_at as added_at, 0 as ord
        from public.courses c
        join auth.users u on u.id = c.owner_id
        left join public.profiles p on p.id = c.owner_id
       where c.id = p_course
      union all
      select o.user_id, p.display_name, case when manage then u.email::text end, o.role, o.created_at,
             case o.role when 'assistant' then 1 else 2 end
        from public.course_operators o
        join auth.users u on u.id = o.user_id
        left join public.profiles p on p.id = o.user_id
       where o.course_id = p_course
    ) t order by t.ord, t.added_at;
end;
$$;

-- 메일로 팀원 넣기(이미 있으면 역할만 바꾼다). 결과 {ok, status, message}
create or replace function public.course_add_member(p_course uuid, p_email text, p_role text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  mail text := lower(btrim(coalesce(p_email, '')));
  r text := coalesce(p_role, 'manager');
  uid uuid;
  found_n int;
  old_role text;
begin
  if not public.can_manage_course(p_course) then raise exception '이 수업의 주강사만 할 수 있어요.' using errcode = '42501'; end if;
  if r not in ('assistant', 'manager') then
    return jsonb_build_object('ok', false, 'status', 'bad_role', 'message', '역할을 골라 주세요.');
  end if;
  if char_length(mail) > 254 or mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return jsonb_build_object('ok', false, 'status', 'bad_email', 'message', '메일 주소 모양을 확인해 주세요.');
  end if;
  select count(*)::int, min(u.id::text)::uuid into found_n, uid from auth.users u where lower(u.email::text) = mail;
  if found_n <> 1 then
    return jsonb_build_object('ok', false, 'status', 'not_found',
      'message', '이 메일로 가입한 계정이 없어요. ClassFlow에 이 메일로 가입한 뒤 다시 추가해 주세요.');
  end if;
  if exists (select 1 from public.courses c where c.id = p_course and c.owner_id = uid) then
    return jsonb_build_object('ok', false, 'status', 'owner', 'message', '주강사 본인은 팀원으로 넣지 않아도 돼요.');
  end if;
  insert into public.profiles(id) values (uid) on conflict (id) do nothing;
  update public.profiles set roles = roles || array['operator'] where id = uid and not ('operator' = any(roles));
  select o.role into old_role from public.course_operators o where o.course_id = p_course and o.user_id = uid;
  insert into public.course_operators(course_id, user_id, role) values (p_course, uid, r)
    on conflict (course_id, user_id) do update set role = excluded.role;
  return jsonb_build_object('ok', true,
    'status', case when old_role is null then 'added' when old_role = r then 'already' else 'changed' end,
    'message', case when old_role is null then '팀원으로 추가했어요.' when old_role = r then '이미 같은 역할이에요.' else '역할을 바꿨어요.' end);
end;
$$;

-- 팀원 빼기. 맡은 과정이 하나도 안 남으면 operator 역할도 뺀다(admin_remove_course_operator와 같은 규칙)
create or replace function public.course_remove_member(p_course uuid, p_user uuid)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare removed int; left_n int;
begin
  if not public.can_manage_course(p_course) then raise exception '이 수업의 주강사만 할 수 있어요.' using errcode = '42501'; end if;
  delete from public.course_operators o where o.course_id = p_course and o.user_id = p_user;
  get diagnostics removed = row_count;
  select count(*)::int into left_n from public.course_operators o where o.user_id = p_user;
  if left_n = 0 then
    update public.profiles p
       set roles = case when cardinality(array_remove(p.roles, 'operator')) = 0 then array['student']::text[] else array_remove(p.roles, 'operator') end
     where p.id = p_user and 'operator' = any(p.roles);
  end if;
  return jsonb_build_object('ok', removed = 1, 'message', case when removed = 1 then '팀에서 뺐어요.' else '이미 팀원이 아니에요.' end);
end;
$$;

revoke all on function public.course_team(uuid) from public, anon;
revoke all on function public.course_add_member(uuid, text, text) from public, anon;
revoke all on function public.course_remove_member(uuid, uuid) from public, anon;
grant execute on function public.course_team(uuid) to authenticated;
grant execute on function public.course_add_member(uuid, text, text) to authenticated;
grant execute on function public.course_remove_member(uuid, uuid) to authenticated;

-- 수업 참여 현황: 관리자 · 주강사 · 팀원
create or replace function public.ops_courses()
returns table (id uuid, slug text, title text, org text, starts_on date, ends_on date)
language sql stable security definer set search_path = '' as $$
  select c.id, c.slug, c.title, c.org, c.starts_on, c.ends_on
  from public.courses c
  where public.has_role('admin') or public.can_view_course(c.id)
  order by c.starts_on desc nulls last, c.title;
$$;

commit;
