-- GAME-211 집 더 짓기 · 판타지 월세 낮추기 (2026-12-17 사용자 「남는 공간에 집 몇채 더」「판타지모험대 집은 1800으로 낮춰」).
-- 20261217_house_rent.sql을 이미 적용한 DB에 더한다(새 DB는 그 파일만으로 같은 상태가 된다).
-- 집 m4(중세) · f3(판타지) 추가, 판타지 주 월세 2,000 → 1,800. 함수 본문은 20261217_house_rent.sql과 같다.
begin;

alter table public.house_leases drop constraint house_leases_house_check;
alter table public.house_leases add constraint house_leases_house_check check (house in ('m1', 'm2', 'm3', 'm4', 'f1', 'f2', 'f3'));

create or replace function public.house_rent_of(p_house text) returns integer
language sql immutable set search_path = '' as $$
  select case when p_house like 'f%' then 1800 else 1500 end;
$$;

create or replace function public.house_act(p_house text, p_do text, p_grade integer default null, p_pick text[] default null, p_text text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); l public.house_leases; bal integer; cost integer; t text; n integer;
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 마을이에요.' using errcode = '42501';
  end if;
  if p_do = 'seen' then
    update public.house_evictions set seen = true where owner = uid and not seen;
    return public.house_state();
  end if;
  if p_house is null or p_house not in ('m1', 'm2', 'm3', 'm4', 'f1', 'f2', 'f3') or p_do is null or p_do not in ('rent', 'prepay', 'upgrade', 'leave', 'yard', 'greet', 'report', 'ungreet') then
    raise exception '집을 다시 확인해 주세요.' using errcode = '22023';
  end if;
  if p_house like 'f%' and not public.fantasy_open_for_me() then
    raise exception '아직 들어갈 수 없는 곳이에요.' using errcode = '42501';
  end if;
  perform public.house_settle();
  -- 같은 집 · 같은 사람의 요청을 한 줄로 세운다
  perform pg_advisory_xact_lock(hashtextextended('house:' || p_house, 211));
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 211));
  select * into l from public.house_leases where house = p_house for update;
  select coalesce(sum(amount), 0) into bal from public.footprints where user_id = uid;

  if p_do = 'rent' then
    if l.house is not null then
      if l.owner = uid then return public.house_state(); end if;
      raise exception '방금 다른 분이 입주했어요.' using errcode = 'P0001';
    end if;
    cost := public.house_rent_of(p_house);
    if bal < cost then raise exception '발자국이 %개 모자라요.', cost - bal using errcode = 'P0001'; end if;
    perform public.house_charge(uid, cost, 'house:' || p_house || ':rent');
    insert into public.house_leases(house, owner, paid_until) values (p_house, uid, now() + interval '7 days');
    return public.house_state();
  end if;

  if p_do = 'report' then
    if l.house is null or l.greet = '' then raise exception '신고할 인사말이 없어요.' using errcode = 'P0001'; end if;
    if l.owner = uid then raise exception '내 인사말은 신고할 수 없어요.' using errcode = 'P0001'; end if;
    insert into public.house_greet_reports(house, reporter_id) values (p_house, uid) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then update public.house_leases set greet_reports = greet_reports + 1, greet_hidden = greet_hidden or greet_reports + 1 >= 3 where house = p_house; end if;
    return public.house_state();
  end if;
  if p_do = 'ungreet' then
    if not public.has_role('admin') then raise exception '관리자만 할 수 있어요.' using errcode = '42501'; end if;
    delete from public.house_greet_reports where house = p_house;
    update public.house_leases set greet = '', greet_reports = 0, greet_hidden = false where house = p_house;
    return public.house_state();
  end if;

  if l.house is null or l.owner <> uid then raise exception '내 집이 아니에요.' using errcode = 'P0001'; end if;
  if p_do = 'leave' then
    insert into public.house_evictions(house, owner, grade, why, seen, weeks) values (l.house, uid, l.grade, 'left', true, l.weeks);
    delete from public.house_leases where house = p_house;
  elsif p_do = 'greet' then
    -- 줄바꿈 · 이어진 빈칸은 한 칸으로. 글을 올리지 못하게 된 계정은 쓸 수 없다
    t := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
    if length(t) > 30 then raise exception '인사말은 30자까지 쓸 수 있어요.' using errcode = 'P0001'; end if;
    if t <> '' and public.is_upload_banned(uid) then raise exception '지금은 글을 쓸 수 없어요.' using errcode = 'P0001'; end if;
    if t is distinct from l.greet then
      delete from public.house_greet_reports where house = p_house;
      update public.house_leases set greet = t, greet_reports = 0, greet_hidden = false where house = p_house;
    end if;
  elsif p_do = 'yard' then
    if l.grade < 3 then raise exception '마당은 3등급부터 생겨요.' using errcode = 'P0001'; end if;
    if p_pick is null or cardinality(p_pick) <> 2 or p_pick[1] is null or p_pick[2] is null
      or (p_pick[1] <> '' and p_pick[1] = p_pick[2])
      or exists (select 1 from unnest(p_pick) x where x <> '' and not exists (select 1 from public.user_pets u where u.user_id = uid and u.pet = x)) then
      raise exception '마당에 둘 친구를 다시 골라 주세요.' using errcode = 'P0001';
    end if;
    update public.house_leases set yard = p_pick where house = p_house;
  elsif p_do = 'prepay' then
    -- 미리 내기는 한 주까지만(남은 기간이 7일을 넘으면 더 낼 수 없다)
    if l.paid_until > now() + interval '7 days' then raise exception '이미 다음 주까지 냈어요.' using errcode = 'P0001'; end if;
    cost := public.house_rent_of(p_house);
    if bal < cost then raise exception '발자국이 %개 모자라요.', cost - bal using errcode = 'P0001'; end if;
    perform public.house_charge(uid, cost, 'house:' || p_house || ':rent');
    update public.house_leases set paid_until = paid_until + interval '7 days', weeks = weeks + 1 where house = p_house;
  else
    if l.grade >= 5 then raise exception '이미 가장 높은 등급이에요.' using errcode = 'P0001'; end if;
    if p_grade is distinct from l.grade then raise exception '등급이 이미 바뀌었어요. 다시 확인해 주세요.' using errcode = '40001'; end if;
    cost := public.house_upgrade_cost(p_house, l.grade);
    if bal < cost then raise exception '발자국이 %개 모자라요.', cost - bal using errcode = 'P0001'; end if;
    perform public.house_charge(uid, cost, 'house:' || p_house || ':up' || (l.grade + 1));
    update public.house_leases set grade = grade + 1 where house = p_house;
  end if;
  return public.house_state();
end;
$$;

commit;
