-- GAME-211 빈 집 분양 · 월세 · 등급 올리기 (2026-12-17)
-- 집 일곱 채(중세 m1 · m2 · m3(풍차) · m4, 판타지 f1 · f2 · f3. m4 · f3과 판타지 월세 1,800은 20261217_house_rent_more.sql로 더함). 값은 lib/space/houses.ts와 같아야 한다(tests/houses.test.mjs가 맞춰 본다).
-- 주 월세: 중세 1,500 · 판타지 2,000(등급과 상관없음). 올리는 값: 중세 1,500 / 3,000 / 5,000 / 8,000, 판타지 2,000 / 4,000 / 7,000 / 12,000.
-- 한 주 = 입주한 시각부터 7일. 끝나는 시각이 지나면 다음에 누구든 집 상태를 읽을 때 잔액에서 다음 주 월세가 빠지고, 모자라면 집이 빈다(유예 없음).
-- 여러 채 허용. 낸 발자국은 사라지고 돌려주지 않는다. 입주자가 바뀌면 1등급부터.
-- 2026-12-17 개발 DB(yuco-store-dev)에 적용 · 시험함. 운영 DB에는 아직 없다(2026-12-17 읽기로 확인: 아래 선행 조건은 운영에 모두 있고, 집 표 · 함수와 이름이 겹치는 것은 없다). 발자국 종류 shop · fantasy_open_for_me() · user_pets(stage · awake_mins) · has_role() · is_upload_banned()가 먼저 있어야 한다. 되돌리기: 20261217_house_rent.rollback.sql
begin;

create table public.house_leases (
  house text primary key check (house in ('m1', 'm2', 'm3', 'm4', 'f1', 'f2', 'f3')),
  owner uuid not null references auth.users(id) on delete cascade,
  grade smallint not null default 1 check (grade between 1 and 5),
  paid_until timestamptz not null,
  weeks integer not null default 1 check (weeks >= 1),
  since timestamptz not null default now(),
  -- 마당 두 칸(왼쪽 · 오른쪽)에 둔 드래곤 · 신수(user_pets.pet). null이면 고른 적 없음(데리고 다니는 것 → 많이 자란 것 순으로 채운다), 빈 칸은 ''
  yard text[] check (yard is null or cardinality(yard) = 2),
  -- 한 줄 인사말(집주인이 직접 쓴다, 30자). 신고가 3건 쌓이면 가려지고(greet_hidden), 고쳐 쓰면 신고가 지워진다
  greet text not null default '' check (length(greet) <= 30),
  greet_reports integer not null default 0,
  greet_hidden boolean not null default false
);
create index house_leases_owner on public.house_leases(owner);
alter table public.house_leases enable row level security;

-- 집을 잃은 기록(다음 접속 때 알림창). why: unpaid 미납 · left 스스로 나감
create table public.house_evictions (
  id bigint generated always as identity primary key,
  house text not null, owner uuid not null references auth.users(id) on delete cascade,
  grade smallint not null, why text not null check (why in ('unpaid', 'left')),
  at timestamptz not null default now(), seen boolean not null default false,
  -- 그 집에서 낸 주 수(칭호 「밀리지 않고 낸 월세」가 집을 비운 뒤에도 남게)
  weeks integer not null default 0
);
create index house_evictions_owner on public.house_evictions(owner) where not seen;
alter table public.house_evictions enable row level security;

-- 인사말 신고(한 사람이 한 집에 한 번). 인사말이 바뀌거나 집이 비면 지운다
create table public.house_greet_reports (
  house text not null references public.house_leases(house) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (house, reporter_id)
);
alter table public.house_greet_reports enable row level security;
-- 세 표 모두 정책을 두지 않는다. 아래 함수(security definer)로만 읽고 쓴다

create or replace function public.house_rent_of(p_house text) returns integer
language sql immutable set search_path = '' as $$
  select case when p_house like 'f%' then 1800 else 1500 end;
$$;

-- p_grade: 지금 등급. 다음 등급으로 올리는 값(5등급이면 null)
create or replace function public.house_upgrade_cost(p_house text, p_grade integer) returns integer
language sql immutable set search_path = '' as $$
  select case when p_house like 'f%' then (array[2000, 4000, 7000, 12000])[p_grade] else (array[1500, 3000, 5000, 8000])[p_grade] end;
$$;

-- 발자국을 뺀다. 한 줄은 -10,000까지라(footprints_amount_check) 넘으면 나눠 적는다
create or replace function public.house_charge(p_user uuid, p_amount integer, p_ref text) returns void
language plpgsql security definer set search_path = '' as $$
declare rest integer := p_amount; part integer; n integer := 0;
begin
  while rest > 0 loop
    part := least(rest, 10000); n := n + 1;
    insert into public.footprints(user_id, kind, ref, amount, day)
      values (p_user, 'shop', p_ref || ':' || n || ':' || gen_random_uuid(), -part, (now() at time zone 'Asia/Seoul')::date);
    rest := rest - part;
  end loop;
end;
$$;
revoke all on function public.house_charge(uuid, integer, text) from public, anon, authenticated;

-- 끝난 주를 정산한다: 잔액이 되면 다음 주 월세를 빼고, 안 되면 집을 비운다
create or replace function public.house_settle() returns void
language plpgsql security definer set search_path = '' as $$
declare l public.house_leases; bal integer; rent integer;
begin
  for l in select * from public.house_leases where paid_until <= now() order by paid_until for update skip locked loop
    perform pg_advisory_xact_lock(hashtextextended(l.owner::text, 211));
    rent := public.house_rent_of(l.house);
    while l.paid_until <= now() loop
      select coalesce(sum(amount), 0) into bal from public.footprints where user_id = l.owner;
      if bal < rent then
        insert into public.house_evictions(house, owner, grade, why, weeks) values (l.house, l.owner, l.grade, 'unpaid', l.weeks);
        delete from public.house_leases where house = l.house;
        l.house := null;
        exit;
      end if;
      perform public.house_charge(l.owner, rent, 'house:' || l.house || ':rent');
      l.paid_until := l.paid_until + interval '7 days'; l.weeks := l.weeks + 1;
    end loop;
    if l.house is not null then update public.house_leases set paid_until = l.paid_until, weeks = l.weeks where house = l.house; end if;
  end loop;
end;
$$;
revoke all on function public.house_settle() from public, anon, authenticated;

-- 드래곤 · 신수의 마을 표시 값(lib/space/pets.ts petTag): 드래곤은 이름+단계(mars3), 신수는 이름+각성 ★(cheongryong2).
-- 신수 이름은 lib/space/guardians.ts, 각성 기준(600 · 1800분)은 guardian_awake와 같다
create or replace function public.house_pet_tag(p_pet text, p_stage integer, p_mins integer) returns text
language sql immutable set search_path = '' as $$
  select case when p_pet in ('cheongryong', 'jujak', 'hwangryong', 'baekho', 'hyeonmu')
    then p_pet || (case when p_mins >= 1800 then 3 when p_mins >= 600 then 2 else 1 end)
    else p_pet || (case when p_stage > 0 then p_stage::text else '' end) end;
$$;

-- 마당 두 칸에 보일 것(표시 값 둘, 빈 칸은 null). 고른 적이 없으면 데리고 다니는 것 → 많이 자란 것 순으로 채운다.
-- 골라 둔 것을 더는 갖고 있지 않으면 그 칸은 빈다
create or replace function public.house_yard(p_owner uuid, p_yard text[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when p_yard is null then (
    select jsonb_build_array(max(t.tag) filter (where t.n = 1), max(t.tag) filter (where t.n = 2)) from (
      select public.house_pet_tag(u.pet, u.stage, u.awake_mins) tag,
        row_number() over (order by u.following desc, (case when u.pet in ('cheongryong', 'jujak', 'hwangryong', 'baekho', 'hyeonmu') then 3 else least(u.stage, 3) end) desc, u.obtained_at) n
      from public.user_pets u where u.user_id = p_owner) t where t.n <= 2)
  else jsonb_build_array(
    (select public.house_pet_tag(u.pet, u.stage, u.awake_mins) from public.user_pets u where u.user_id = p_owner and u.pet = p_yard[1]),
    (select public.house_pet_tag(u.pet, u.stage, u.awake_mins) from public.user_pets u where u.user_id = p_owner and u.pet = p_yard[2])) end;
$$;
revoke all on function public.house_yard(uuid, text[]) from public, anon, authenticated;

-- 집 다섯 채의 지금 상태 + 내 잔액 + 내가 아직 못 본 퇴거 알림 + 내가 가진 드래곤 · 신수(마당 고르기용)
create or replace function public.house_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); admin boolean := public.has_role('admin');
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 마을이에요.' using errcode = '42501';
  end if;
  perform public.house_settle();
  return jsonb_build_object(
    'now', now(), 'admin', admin,
    'balance', (select coalesce(sum(amount), 0) from public.footprints where user_id = uid),
    'houses', coalesce((
      select jsonb_agg(jsonb_build_object('id', l.house, 'owner', coalesce(p.display_name, '이름 없음'), 'mine', l.owner = uid,
        'grade', l.grade, 'paidUntil', l.paid_until, 'weeks', l.weeks,
        'yard', case when l.grade >= 3 then public.house_yard(l.owner, l.yard) else '[null, null]'::jsonb end, 'picked', l.yard is not null,
        -- 가려진 인사말은 집주인과 관리자에게만 보인다
        'greet', case when not l.greet_hidden or l.owner = uid or admin then l.greet else '' end, 'greetHidden', l.greet_hidden and (l.owner = uid or admin),
        'reports', case when admin then l.greet_reports else 0 end,
        'reported', exists (select 1 from public.house_greet_reports r where r.house = l.house and r.reporter_id = uid)) order by l.house)
        from public.house_leases l left join public.profiles p on p.id = l.owner), '[]'::jsonb),
    'lost', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'house', e.house, 'grade', e.grade, 'why', e.why, 'at', e.at) order by e.id)
        from public.house_evictions e where e.owner = uid and not e.seen and e.why = 'unpaid'), '[]'::jsonb),
    'pets', coalesce((
      select jsonb_agg(jsonb_build_object('id', u.pet, 'tag', public.house_pet_tag(u.pet, u.stage, u.awake_mins)) order by u.obtained_at)
        from public.user_pets u where u.user_id = uid), '[]'::jsonb)
  );
end;
$$;

-- p_do: rent 입주(첫 주 월세) · prepay 한 주 미리 내기 · upgrade 등급 올리기 · leave 나가기 · seen 퇴거 알림 확인 · yard 마당 두 칸 고르기
--       greet 인사말 쓰기(p_text, 빈 글은 지우기) · report 남의 인사말 신고 · ungreet 관리자가 인사말 지우기
-- p_pick: yard 때 [왼쪽, 오른쪽]에 둘 드래곤 · 신수(빈 칸은 '')
-- p_grade: upgrade 때 화면이 보고 있던 등급(두 번 눌러 두 단계 오르지 않게)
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

revoke all on function public.house_state() from public, anon;
revoke all on function public.house_act(text, text, integer, text[], text) from public, anon;
grant execute on function public.house_state() to authenticated;
grant execute on function public.house_act(text, text, integer, text[], text) to authenticated;

-- 칭호(GAME-213 lib/space/titles.ts)에 쓰는 집 기록: house 입주한 적 · houses 지금 가진 집 수 · rent 한 집에서 가장 오래 낸 주 수 ·
-- lord 중세 5등급 집 · keeper 판타지 5등급 집(집을 잃으면 사라진다)
create or replace function public.my_house_titles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- home: 지금 사는 집 가운데 가장 높은 등급(이름표 집 표시용, 칭호 기록은 아니다). 없으면 0
    'home', (select coalesce(max(grade), 0) from public.house_leases where owner = auth.uid() and paid_until > now()),
    'house', (select (exists (select 1 from public.house_leases where owner = auth.uid()) or exists (select 1 from public.house_evictions where owner = auth.uid()))::int),
    'houses', (select count(*) from public.house_leases where owner = auth.uid() and paid_until > now()),
    'rent', greatest((select coalesce(max(weeks), 0) from public.house_leases where owner = auth.uid()), (select coalesce(max(weeks), 0) from public.house_evictions where owner = auth.uid())),
    'lord', (select count(*) from public.house_leases where owner = auth.uid() and paid_until > now() and grade = 5 and house like 'm%'),
    'keeper', (select count(*) from public.house_leases where owner = auth.uid() and paid_until > now() and grade = 5 and house like 'f%'));
$$;
revoke all on function public.my_house_titles() from public, anon;
grant execute on function public.my_house_titles() to authenticated;

commit;
