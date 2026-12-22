-- GAL-09 결과물로 HTML 파일 한 개 올리기 (2026-12-22, 새싹 2기 1주차 「자기소개 및 앱 구상」)
-- 학생이 만든 HTML은 믿을 수 없는 코드다. 파일은 공개 Storage가 아니라 이 표에 두고,
-- 볼 수 있는 사람만 post_html_for_viewer로 읽어서 서버가 sandbox 헤더를 붙여 내보낸다.
-- 읽기는 로그인한 사람만(자기소개라 개인정보가 들어 있다). 열쇠 링크만 가진 비회원은 읽지 못한다.
begin;

alter table public.posts add column has_html boolean not null default false;

create table public.post_html (
  post_id uuid primary key references public.posts(id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 120 and file_name ~* '\.html?$'),
  content text not null check (octet_length(content) between 1 and 2097152),
  created_at timestamptz not null default now()
);
-- 정책을 두지 않는다: 표를 직접 읽고 쓰지 못하고 아래 함수로만 다룬다.
alter table public.post_html enable row level security;
revoke all on public.post_html from anon, authenticated;

alter table public.posts drop constraint posts_has_content;
alter table public.posts add constraint posts_has_content
  check (cardinality(images) + cardinality(links) >= 1 or btrim(body) <> '' or has_html);

-- 올리기: create_post와 같은 검사(로그인·닉네임·강의 접근·하루 3개). 동의·정지는 posts 트리거가 막는다.
create function public.create_html_post(p_slug text, p_key text, p_lesson integer, p_title text, p_body text,
  p_file_name text, p_html text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  target uuid;
  today_count integer;
  new_id uuid;
begin
  if uid is null then raise exception '로그인이 필요해요.' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = uid and display_name is not null) then
    raise exception '닉네임을 먼저 정해 주세요.' using errcode = '42501';
  end if;
  if p_html is null or octet_length(p_html) = 0 or octet_length(p_html) > 2097152
     or p_file_name is null or p_file_name !~* '\.html?$' then
    raise exception 'HTML 파일을 확인해 주세요.' using errcode = '23514';
  end if;
  select l.id into target from public.course_for_viewer(p_slug, p_key) c join public.lessons l on l.course_id = c.id where l.number = p_lesson;
  if target is null then raise exception '차시를 찾을 수 없어요.' using errcode = 'P0002'; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text || target::text, 0));
  select count(*) into today_count from public.posts
   where user_id = uid and lesson_id = target
     and created_at >= (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul');
  if today_count >= 3 then raise exception '한 차시에는 하루 3개까지 올릴 수 있어요.' using errcode = 'P0001'; end if;
  insert into public.posts(lesson_id, user_id, title, body, has_html)
  values (target, uid, btrim(coalesce(p_title, '')), coalesce(p_body, ''), true)
  returning id into new_id;
  insert into public.post_html(post_id, file_name, content) values (new_id, btrim(p_file_name), p_html);
  return new_id;
end;
$$;

-- 보기: 로그인 + 그 강의를 볼 수 있음 + 보이는 결과물(내 것은 숨김도).
create function public.post_html_for_viewer(p_slug text, p_key text, p_lesson integer, p_post uuid)
returns table (file_name text, content text)
language sql stable security definer set search_path = '' as $$
  select h.file_name, h.content
    from public.course_for_viewer(p_slug, p_key) c
    join public.lessons l on l.course_id = c.id and l.number = p_lesson
    join public.posts p on p.lesson_id = l.id and p.id = p_post
    join public.post_html h on h.post_id = p.id
   where (select auth.uid()) is not null
     and (p.status = 'visible' or (p.status = 'hidden' and p.user_id = (select auth.uid())));
$$;

-- 목록·상세가 HTML 결과물인지 알 수 있게 has_html을 더한다(돌려주는 모양이 바뀌어 다시 만든다).
drop function public.posts_for_viewer(text, text, integer, text, integer, integer, uuid);
create function public.posts_for_viewer(p_slug text, p_key text, p_lesson integer,
  p_sort text default 'new', p_limit integer default 24, p_offset integer default 0, p_post uuid default null)
returns table (id uuid, title text, body text, images text[], links text[], status text, like_count integer,
  comment_count integer, pinned boolean, created_at timestamptz, author text, is_mine boolean, liked boolean, has_html boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, p.body, p.images, p.links, p.status, p.like_count, p.comment_count, p.pinned, p.created_at,
         coalesce(pr.display_name, '익명'), p.user_id = (select auth.uid()),
         exists (select 1 from public.post_likes k where k.post_id = p.id and k.user_id = (select auth.uid())),
         p.has_html
    from public.course_for_viewer(p_slug, p_key) c
    join public.lessons l on l.course_id = c.id and l.number = p_lesson
    join public.posts p on p.lesson_id = l.id
    left join public.profiles pr on pr.id = p.user_id
   where (p.status = 'visible' or (p.status = 'hidden' and p.user_id = (select auth.uid())))
     and (p_post is null or p.id = p_post)
   order by p.pinned desc,
            case when p_sort = 'popular' then p.like_count end desc nulls last,
            p.created_at desc, p.id
   limit least(greatest(coalesce(p_limit, 24), 1), 60) offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function public.posts_for_viewer(text, text, integer, text, integer, integer, uuid) from public;
grant execute on function public.posts_for_viewer(text, text, integer, text, integer, integer, uuid) to anon, authenticated, service_role;
revoke all on function public.create_html_post(text, text, integer, text, text, text, text),
  public.post_html_for_viewer(text, text, integer, uuid) from public, anon;
grant execute on function public.create_html_post(text, text, integer, text, text, text, text),
  public.post_html_for_viewer(text, text, integer, uuid) to authenticated, service_role;

commit;
