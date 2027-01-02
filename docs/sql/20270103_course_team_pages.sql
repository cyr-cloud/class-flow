-- CLS-21 과정 안 팀 페이지 (2027-01-03)
-- 사용자 「팀프로젝트 기간마다 팀끼리 편집할 수 있는 노션 페이지를 하나씩 만들어 줬는데, 학생들이 만들 수 있는 기능」
--        「과정 안에 만드는 게 좋을 거 같고, 한 과정 안에도 기간마다 팀이 변경될 수 있어」 · 보는 사람은 「우리 팀과 강사만」
-- · 강사가 기간(course_projects)을 열면 학생이 그 기간의 팀을 만든다. 팀원은 팀장이 알려 준 참여 코드로 들어온다(한 기간에 한 팀)
-- · 글은 칸마다 한 줄(project_team_docs). 저장할 때 내가 읽은 판 번호가 지금 판과 다르면 덮어쓰지 않는다
-- · 학생은 표를 직접 읽거나 쓰지 못하고 아래 함수로만 쓴다. 강사와 운영자는 읽기, 주강사와 관리자는 고치기도 한다
-- 되돌리기: 20270103_course_team_pages.rollback.sql (팀 글도 같이 지워진다)
begin;

create table public.course_projects (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  starts_on date not null,
  ends_on date not null,
  guide_md text not null default '' check (char_length(guide_md) <= 5000),
  created_at timestamptz not null default now(),
  check (starts_on <= ends_on)
);
create index course_projects_course on public.course_projects (course_id, starts_on);

create table public.project_teams (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.course_projects(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  join_code text not null check (join_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  -- 팀 아이콘: '' 이면 기본, 'preset:이름' 은 준비된 그림, data: 는 팀이 올린 사진(브라우저에서 160px로 줄여 보낸다)
  icon text not null default '' check (icon = '' or icon ~ '^preset:[a-z]{2,20}$' or (char_length(icon) <= 40000 and icon ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$')),
  created_at timestamptz not null default now(),
  unique (project_id, name),
  unique (project_id, join_code)
);

create table public.project_team_members (
  team_id uuid not null references public.project_teams(id) on delete cascade,
  project_id uuid not null references public.course_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id),
  unique (project_id, user_id)
);

create table public.project_team_docs (
  team_id uuid not null references public.project_teams(id) on delete cascade,
  key text not null check (key ~ '^(members|rules|links|(doc|daily|feedback):[a-z0-9-]{2,30})$'),
  body_md text not null default '' check (char_length(body_md) <= 30000),
  version integer not null default 0,
  updated_by text not null default '',
  updated_at timestamptz,
  editing_user uuid,
  editing_name text not null default '',
  editing_at timestamptz,
  primary key (team_id, key)
);

alter table public.course_projects enable row level security;
alter table public.project_teams enable row level security;
alter table public.project_team_members enable row level security;
alter table public.project_team_docs enable row level security;
revoke all on public.course_projects, public.project_teams, public.project_team_members, public.project_team_docs from anon, authenticated;
grant select, insert, update, delete on public.course_projects to authenticated;
grant select, delete on public.project_teams, public.project_team_members to authenticated;
grant select on public.project_team_docs to authenticated;
grant all on public.course_projects, public.project_teams, public.project_team_members, public.project_team_docs to service_role;

create policy course_projects_read on public.course_projects for select to authenticated using (public.can_view_course(course_id));
create policy course_projects_manage on public.course_projects for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
create policy project_teams_read on public.project_teams for select to authenticated
  using (exists (select 1 from public.course_projects p where p.id = project_id and public.can_view_course(p.course_id)));
create policy project_teams_delete on public.project_teams for delete to authenticated
  using (exists (select 1 from public.course_projects p where p.id = project_id and public.can_manage_course(p.course_id)));
create policy project_team_members_read on public.project_team_members for select to authenticated
  using (exists (select 1 from public.course_projects p where p.id = project_id and public.can_view_course(p.course_id)));
create policy project_team_members_delete on public.project_team_members for delete to authenticated
  using (exists (select 1 from public.course_projects p where p.id = project_id and public.can_manage_course(p.course_id)));
create policy project_team_docs_read on public.project_team_docs for select to authenticated
  using (exists (select 1 from public.project_teams t join public.course_projects p on p.id = t.project_id where t.id = team_id and public.can_view_course(p.course_id)));

-- 이 팀에서 나: member(팀원) | manage(주강사, 관리자) | view(보조강사, 운영매니저) | null
create function public.team_access(p_team uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.project_team_members m where m.team_id = p_team and m.user_id = (select auth.uid())) then 'member'
    when public.can_manage_course(p.course_id) then 'manage'
    when public.can_view_course(p.course_id) then 'view' end
  from public.project_teams t join public.course_projects p on p.id = t.project_id where t.id = p_team;
$$;

-- 학생 과정 화면: 기간 목록과 내 팀. 다른 팀은 이름과 인원만
create function public.course_projects_for_viewer(p_slug text, p_key text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'title', p.title, 'starts_on', p.starts_on, 'ends_on', p.ends_on, 'guide_md', p.guide_md,
      'mine', (select m.team_id from public.project_team_members m where m.project_id = p.id and m.user_id = (select auth.uid())),
      'teams', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'icon', t.icon,
                  'members', (select count(*) from public.project_team_members m where m.team_id = t.id)) order by t.name), '[]'::jsonb)
                from public.project_teams t where t.project_id = p.id)
    ) order by p.starts_on desc, p.created_at desc), '[]'::jsonb)
  from public.course_for_viewer(p_slug, p_key) c join public.course_projects p on p.course_id = c.id;
$$;

-- 팀 만들기 또는 코드로 들어가기. {ok, team} 또는 {error}
create function public.team_enter(p_slug text, p_key text, p_project uuid, p_member text, p_name text default null, p_code text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); who text := btrim(coalesce(p_member, '')); team_name text := btrim(coalesce(p_name, '')); tid uuid; code text; i integer := 0;
begin
  if uid is null then return jsonb_build_object('error', 'login'); end if;
  if char_length(who) not between 1 and 30 then return jsonb_build_object('error', 'member'); end if;
  if not exists (select 1 from public.course_for_viewer(p_slug, p_key) c join public.course_projects p on p.course_id = c.id where p.id = p_project) then
    return jsonb_build_object('error', 'project');
  end if;
  -- 같은 기간의 팀 만들기와 들어가기는 한 줄로 세운다(정원과 팀 수 검사)
  perform 1 from public.course_projects where id = p_project for update;
  if exists (select 1 from public.project_team_members m where m.project_id = p_project and m.user_id = uid) then return jsonb_build_object('error', 'already'); end if;
  if p_code is not null then
    select t.id into tid from public.project_teams t where t.project_id = p_project and t.join_code = upper(btrim(p_code));
    if tid is null then return jsonb_build_object('error', 'code'); end if;
    if (select count(*) from public.project_team_members m where m.team_id = tid) >= 20 then return jsonb_build_object('error', 'full'); end if;
  else
    if char_length(team_name) not between 1 and 40 then return jsonb_build_object('error', 'name'); end if;
    if exists (select 1 from public.project_teams t where t.project_id = p_project and t.name = team_name) then return jsonb_build_object('error', 'taken'); end if;
    if (select count(*) from public.project_teams t where t.project_id = p_project) >= 60 then return jsonb_build_object('error', 'many'); end if;
    loop
      select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1), '') into code from generate_series(1, 6);
      exit when not exists (select 1 from public.project_teams t where t.project_id = p_project and t.join_code = code);
      i := i + 1; if i > 20 then return jsonb_build_object('error', 'retry'); end if;
    end loop;
    insert into public.project_teams(project_id, name, join_code) values (p_project, team_name, code) returning id into tid;
  end if;
  insert into public.project_team_members(team_id, project_id, user_id, name) values (tid, p_project, uid, who);
  return jsonb_build_object('ok', true, 'team', tid);
end;
$$;

-- 팀에서 나가기. 마지막 사람이 나가도 글은 남는다(강사가 지운다)
create function public.team_leave(p_team uuid) returns boolean
language sql security definer set search_path = '' as $$
  with gone as (delete from public.project_team_members where team_id = p_team and user_id = (select auth.uid()) returning 1) select exists (select 1 from gone);
$$;

create function public.team_page(p_team uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'name', t.name, 'icon', t.icon, 'join_code', t.join_code, 'access', a.access,
    'project', jsonb_build_object('id', p.id, 'title', p.title, 'starts_on', p.starts_on, 'ends_on', p.ends_on, 'guide_md', p.guide_md),
    'course', jsonb_build_object('slug', c.slug, 'title', c.title),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('name', m.name, 'me', m.user_id = (select auth.uid())) order by m.joined_at), '[]'::jsonb) from public.project_team_members m where m.team_id = t.id),
    'docs', (select coalesce(jsonb_object_agg(d.key, jsonb_build_object('body', d.body_md, 'version', d.version, 'by', d.updated_by, 'at', d.updated_at,
               'editing', case when d.editing_at > now() - interval '90 seconds' and d.editing_user is distinct from (select auth.uid()) then d.editing_name end)), '{}'::jsonb)
             from public.project_team_docs d where d.team_id = t.id))
  from public.project_teams t join public.course_projects p on p.id = t.project_id join public.courses c on c.id = p.course_id
  cross join lateral (select public.team_access(t.id) as access) a
  where t.id = p_team and a.access is not null;
$$;

create function public.team_rename(p_team uuid, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.team_access(p_team), '') not in ('member', 'manage') then return 'denied'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 40 then return 'name'; end if;
  update public.project_teams set name = btrim(p_name) where id = p_team;
  return 'ok';
exception when unique_violation then return 'taken';
end;
$$;

-- 강사 피드백(feedback:날짜) 칸은 그 수업의 주강사와 관리자만 쓴다
create function public.team_key_open(p_team uuid, p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_key not like 'feedback:%' or exists (select 1 from public.project_teams t join public.course_projects p on p.id = t.project_id where t.id = p_team and public.can_manage_course(p.course_id));
$$;

create function public.team_set_icon(p_team uuid, p_icon text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.team_access(p_team), '') not in ('member', 'manage') then return 'denied'; end if;
  update public.project_teams set icon = coalesce(p_icon, '') where id = p_team;
  return 'ok';
exception when check_violation then return 'icon';
end;
$$;

-- 이 칸을 고치는 중이라고 알린다(p_on=false면 끝). 화면이 30초마다 부르고 90초가 지나면 사라진다
create function public.team_doc_touch(p_team uuid, p_key text, p_on boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); who text; access text := public.team_access(p_team);
begin
  if coalesce(access, '') not in ('member', 'manage') or not public.team_key_open(p_team, p_key) then return false; end if;
  select m.name into who from public.project_team_members m where m.team_id = p_team and m.user_id = uid;
  if p_on then
    if (select count(*) from public.project_team_docs d where d.team_id = p_team) >= 300 then return false; end if;
    insert into public.project_team_docs(team_id, key, editing_user, editing_name, editing_at) values (p_team, p_key, uid, coalesce(who, '강사'), now())
      on conflict (team_id, key) do update set editing_user = uid, editing_name = excluded.editing_name, editing_at = now()
      where project_team_docs.editing_user = uid or project_team_docs.editing_at is null or project_team_docs.editing_at <= now() - interval '90 seconds';
    return found;
  end if;
  update public.project_team_docs set editing_at = null, editing_user = null where team_id = p_team and key = p_key and editing_user = uid;
  return true;
end;
$$;

-- 저장. p_version은 내가 읽은 판. 그 사이 누가 저장했으면 {conflict: true}와 지금 글을 돌려주고 저장하지 않는다
create function public.team_doc_save(p_team uuid, p_key text, p_body text, p_version integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); who text; access text := public.team_access(p_team); d public.project_team_docs;
begin
  if coalesce(access, '') not in ('member', 'manage') or not public.team_key_open(p_team, p_key) then return jsonb_build_object('error', 'denied'); end if;
  if p_body is null or char_length(p_body) > 30000 then return jsonb_build_object('error', 'long'); end if;
  select m.name into who from public.project_team_members m where m.team_id = p_team and m.user_id = uid;
  perform 1 from public.project_teams where id = p_team for update;
  select * into d from public.project_team_docs where team_id = p_team and key = p_key;
  if not found and (select count(*) from public.project_team_docs x where x.team_id = p_team) >= 300 then return jsonb_build_object('error', 'many'); end if;
  if coalesce(d.version, 0) <> p_version then
    return jsonb_build_object('conflict', true, 'body', d.body_md, 'version', d.version, 'by', d.updated_by);
  end if;
  insert into public.project_team_docs(team_id, key, body_md, version, updated_by, updated_at) values (p_team, p_key, p_body, 1, coalesce(who, '강사'), now())
    on conflict (team_id, key) do update set body_md = excluded.body_md, version = project_team_docs.version + 1, updated_by = excluded.updated_by, updated_at = now(),
      editing_user = case when project_team_docs.editing_user = uid then null else project_team_docs.editing_user end,
      editing_at = case when project_team_docs.editing_user = uid then null else project_team_docs.editing_at end;
  return jsonb_build_object('ok', true, 'version', p_version + 1, 'by', coalesce(who, '강사'));
end;
$$;

revoke all on function public.team_access(uuid), public.team_key_open(uuid, text), public.course_projects_for_viewer(text, text), public.team_enter(text, text, uuid, text, text, text), public.team_leave(uuid),
  public.team_page(uuid), public.team_rename(uuid, text), public.team_set_icon(uuid, text), public.team_doc_touch(uuid, text, boolean), public.team_doc_save(uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.course_projects_for_viewer(text, text) to anon, authenticated;
grant execute on function public.team_enter(text, text, uuid, text, text, text), public.team_leave(uuid), public.team_page(uuid), public.team_rename(uuid, text), public.team_set_icon(uuid, text),
  public.team_doc_touch(uuid, text, boolean), public.team_doc_save(uuid, text, text, integer) to authenticated;
commit;
