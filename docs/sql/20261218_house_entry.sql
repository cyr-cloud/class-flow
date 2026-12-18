-- 집 출입(GAME-214, 2026-12-18 사용자 「집 접속시 초대할 사람 필터링 하는 기능도 있음 좋겠어, 기본값은 누구나 출입가능이고,
-- 집안에서 나만, 초대받은 사람만 변경 가능하도록」).
-- 질문지 답: 초대는 닉네임으로 골라 넣고(30명까지) 내 팀원은 넣지 않아도 초대받은 것으로 본다 · 출입을 좁히면 안에 있던 사람은 문 앞으로.
-- 마을 서버는 DB를 읽지 않는다: 사이트가 house_entry로 확인하고 들어가기 표 · 출입 표를 서명해 준다(lib/space/houseEntry.ts).
-- 집을 비우면(house_leases 줄이 지워지면) 출입 설정 · 초대 목록도 함께 사라진다. 탈퇴하면 초대받은 기록도 지워진다(guest cascade).
-- 선행: 20261217_house_rent.sql(house_leases, game_open_for_me), classflow_team_members, profiles.display_name
begin;

alter table public.house_leases add column if not exists entry text not null default 'all' check (entry in ('all', 'me', 'invited'));

create table if not exists public.house_invites (
  house text not null references public.house_leases(house) on delete cascade,
  guest uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (house, guest)
);
alter table public.house_invites enable row level security; -- 함수로만 읽고 쓴다

-- 이 집에 내가 들어가도 되는가. 집주인에게는 초대 목록과 팀(출입 표에 싣는다)도 준다
create or replace function public.house_entry(p_house text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  l public.house_leases;
  mate boolean;
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 마을이에요.' using errcode = '42501';
  end if;
  select * into l from public.house_leases where house = p_house;
  if not found then return jsonb_build_object('ok', false, 'why', 'empty'); end if;
  if l.owner = uid then
    return jsonb_build_object('ok', true, 'mine', true, 'mode', l.entry,
      'team', (select m.team_id::text from public.classflow_team_members m where m.user_id = uid limit 1),
      'invites', coalesce((select jsonb_agg(jsonb_build_object('id', i.guest, 'name', coalesce(nullif(p.display_name, ''), '이름 없음')) order by i.at)
        from public.house_invites i left join public.profiles p on p.id = i.guest where i.house = l.house), '[]'::jsonb));
  end if;
  mate := exists (select 1 from public.classflow_team_members a join public.classflow_team_members b on a.team_id = b.team_id
    where a.user_id = l.owner and b.user_id = uid);
  return jsonb_build_object('mine', false, 'mode', l.entry,
    'ok', l.entry = 'all' or (l.entry = 'invited' and (mate or exists (select 1 from public.house_invites i where i.house = l.house and i.guest = uid))));
end $$;

-- 집주인만: mode(출입 바꾸기) · invite(초대) · uninvite(초대 빼기)
create or replace function public.house_entry_act(p_do text, p_house text, p_mode text default null, p_user uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  l public.house_leases;
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 마을이에요.' using errcode = '42501';
  end if;
  select * into l from public.house_leases where house = p_house for update;
  if not found or l.owner <> uid then raise exception '내 집에서만 바꿀 수 있어요.'; end if;
  if p_do = 'mode' then
    if p_mode is null or p_mode not in ('all', 'me', 'invited') then raise exception '출입 설정을 다시 골라 주세요.'; end if;
    update public.house_leases set entry = p_mode where house = l.house;
  elsif p_do = 'invite' then
    if p_user is null or p_user = uid or not exists (select 1 from public.profiles where id = p_user) then raise exception '초대할 사람을 다시 골라 주세요.'; end if;
    if (select count(*) from public.house_invites where house = l.house) >= 30 then raise exception '초대는 30명까지예요.'; end if;
    insert into public.house_invites(house, guest) values (l.house, p_user) on conflict do nothing;
  elsif p_do = 'uninvite' then
    delete from public.house_invites where house = l.house and guest = p_user;
  else
    raise exception '잘못된 요청이에요.';
  end if;
  return public.house_entry(p_house);
end $$;

-- 초대할 사람 찾기: 닉네임 앞부분이 같은 사람 8명까지(나는 빼고)
create or replace function public.house_entry_find(p_q text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 마을이에요.' using errcode = '42501';
  end if;
  if p_q is null or length(trim(p_q)) < 1 or length(p_q) > 20 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.display_name)) from (
    select p.id, p.display_name from public.profiles p
    where p.id <> uid and p.display_name ilike replace(replace(replace(trim(p_q), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    order by length(p.display_name), p.display_name limit 8) t), '[]'::jsonb);
end $$;

revoke all on function public.house_entry(text) from public, anon;
revoke all on function public.house_entry_act(text, text, text, uuid) from public, anon;
revoke all on function public.house_entry_find(text) from public, anon;
grant execute on function public.house_entry(text) to authenticated;
grant execute on function public.house_entry_act(text, text, text, uuid) to authenticated;
grant execute on function public.house_entry_find(text) to authenticated;

commit;
