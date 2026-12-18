-- GAME-225 모델하우스 (2026-12-18 사용자 「비어있는 집에 모델하우스 처럼 구경할수있게 예쁘게 가구 배치해서 꾸며놓으면 좋을거같아」「그리고 누구나 들어갈수있도록」)
-- 빈 집(house_leases에 줄이 없는 집)도 들어가기 표를 준다. 꾸민 가구는 화면(lib/space/modelHouse.ts)이 그리고 DB에는 남기지 않는다.
-- 앞선 파일: 20261218_house_entry.sql. 되돌리기: 20261218_house_model.rollback.sql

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
  -- 빈 집은 모델하우스: 누구나 들어가 구경한다(GAME-225)
  if not found then return jsonb_build_object('ok', true, 'mine', false, 'mode', 'all', 'model', true); end if;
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
