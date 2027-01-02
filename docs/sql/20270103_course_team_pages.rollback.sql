-- CLS-21 되돌리기: 팀과 팀 글이 모두 지워진다
begin;
drop function if exists public.team_set_icon(uuid, text), public.team_key_open(uuid, text), public.team_doc_save(uuid, text, text, integer), public.team_doc_touch(uuid, text, boolean), public.team_rename(uuid, text), public.team_page(uuid),
  public.team_leave(uuid), public.team_enter(text, text, uuid, text, text, text), public.course_projects_for_viewer(text, text);
drop table if exists public.project_team_docs, public.project_team_members, public.project_teams, public.course_projects;
drop function if exists public.team_access(uuid);
commit;
