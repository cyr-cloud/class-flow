-- GAME-225 되돌리기: 빈 집은 다시 못 들어간다(20261218_house_entry.sql의 house_entry 그대로)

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
