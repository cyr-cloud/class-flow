-- GAME-212 2단계: 집 안 가구 · 바닥 · 벽지 (2026-12-18)
-- 사용자 「가구는 집이 없어지더라도 내 모습에서 보유 가구 확인할수있게 만들어줘, 다음에 집 샀을때 다시 적용가능하게」
-- 가구는 집이 아니라 계정 것이다: 가진 것(user_furniture)과 놓은 것(house_furniture)을 따로 적는다.
-- 집이 비워지면(house_leases 줄이 지워지면) 놓은 것만 함께 지워지고 가진 것은 남는다. 낸 발자국은 돌려주지 않는다.
-- 값 · 놓는 방식은 lib/space/furniture.ts와 같아야 한다(tests/houses.test.mjs가 이 파일의 값표를 맞춰 본다).
-- 방 넓이 · 등급별 놓는 수는 lib/space/houseRoom.ts ROOM_SIZES · furniture.ts FURNITURE_MAX와 같다.
-- 먼저 20261217_house_rent.sql · _more.sql이 있어야 한다. 되돌리기: 20261218_house_furniture.rollback.sql
begin;

create table public.furniture_items (
  item text primary key,
  price integer not null check (price > 0),
  -- floor 바닥에 놓고 막힘 · rug 깔개(밟고 지나감) · wall 뒷벽 · roomfloor 바닥 무늬 · roomwall 벽지
  kind text not null check (kind in ('floor', 'rug', 'wall', 'roomfloor', 'roomwall'))
);
alter table public.furniture_items enable row level security;
insert into public.furniture_items(item, price, kind) values
  ('bed-single', 900, 'floor'), ('bed-double', 1800, 'floor'), ('bed-canopy', 3000, 'floor'), ('bed-bunk', 2200, 'floor'), ('hammock', 1200, 'floor'), ('sofa-2', 1000, 'floor'),
  ('sofa-3', 1600, 'floor'), ('armchair', 700, 'floor'), ('beanbag', 500, 'floor'), ('rocking-chair', 800, 'floor'), ('floor-cushion', 150, 'rug'), ('kotatsu', 1400, 'floor'),
  ('desk-wood', 800, 'floor'), ('desk-corner', 1500, 'floor'), ('desk-standing', 1100, 'floor'), ('chair-study', 300, 'floor'), ('chair-gaming', 900, 'floor'), ('laptop', 600, 'floor'),
  ('monitor-dual', 1300, 'floor'), ('desk-lamp', 250, 'floor'), ('whiteboard', 700, 'wall'), ('corkboard', 350, 'wall'), ('globe', 400, 'floor'), ('book-stack', 120, 'floor'),
  ('bookshelf-s', 500, 'floor'), ('bookshelf-l', 1200, 'floor'), ('bookshelf-ladder', 2000, 'floor'), ('wardrobe', 1000, 'floor'), ('drawer', 600, 'floor'), ('chest', 800, 'floor'),
  ('display-case', 1500, 'floor'), ('shoe-rack', 300, 'floor'), ('coat-rack', 200, 'floor'), ('basket', 100, 'floor'), ('table-round', 700, 'floor'), ('table-long', 1400, 'floor'),
  ('dining-chair', 200, 'floor'), ('stool', 120, 'floor'), ('kitchen-counter', 1100, 'floor'), ('fridge', 1200, 'floor'), ('oven', 1000, 'floor'), ('tea-set', 250, 'floor'),
  ('coffee-machine', 600, 'floor'), ('snack-bowl', 100, 'floor'), ('floor-lamp', 350, 'floor'), ('candle', 120, 'floor'), ('lantern', 200, 'floor'), ('chandelier', 2000, 'wall'),
  ('string-lights', 400, 'wall'), ('neon-sign', 900, 'wall'), ('mood-lamp', 450, 'floor'), ('fireplace', 2500, 'wall'), ('pot-small', 100, 'floor'), ('pot-monstera', 350, 'floor'),
  ('pot-cactus', 150, 'floor'), ('pot-tree', 700, 'floor'), ('flower-vase', 150, 'floor'), ('hanging-plant', 250, 'wall'), ('bonsai', 500, 'floor'), ('herb-box', 300, 'floor'),
  ('mushroom-pot', 300, 'floor'), ('flower-bed', 800, 'floor'), ('frame-small', 150, 'wall'), ('frame-large', 500, 'wall'), ('frame-set', 600, 'wall'), ('clock', 300, 'wall'),
  ('cuckoo-clock', 700, 'wall'), ('mirror', 400, 'wall'), ('window', 600, 'wall'), ('window-curtain', 900, 'wall'), ('map-poster', 400, 'wall'), ('calendar', 100, 'wall'),
  ('shelf-wall', 300, 'wall'), ('trophy-shelf', 1200, 'wall'), ('rug-round', 400, 'rug'), ('rug-long', 600, 'rug'), ('rug-check', 500, 'rug'), ('rug-fur', 900, 'rug'),
  ('rug-star', 700, 'rug'), ('rug-leaf', 700, 'rug'), ('carpet-red', 1500, 'rug'), ('tatami', 350, 'rug'), ('piano', 2800, 'floor'), ('guitar', 600, 'floor'),
  ('drum', 1800, 'floor'), ('record-player', 900, 'floor'), ('game-console', 1600, 'floor'), ('arcade', 2000, 'floor'), ('easel', 500, 'floor'), ('telescope', 1200, 'floor'),
  ('chess-table', 800, 'floor'), ('aquarium', 1500, 'floor'), ('train-set', 1000, 'rug'), ('plush-bear', 400, 'floor'), ('pet-bed', 400, 'rug'), ('pet-house', 900, 'floor'),
  ('pet-bowl', 100, 'floor'), ('pet-tower', 800, 'floor'), ('dragon-nest', 2000, 'rug'), ('spirit-altar', 3000, 'floor'), ('m-armor', 1500, 'floor'), ('m-throne', 3000, 'floor'),
  ('m-banner', 500, 'wall'), ('m-barrel', 200, 'floor'), ('f-crystal', 1200, 'floor'), ('f-cauldron', 1400, 'floor'), ('f-spellbook', 1000, 'floor'), ('f-mushroom-seat', 400, 'floor'),
  ('o-watercooler', 500, 'floor'), ('o-server', 1800, 'floor'), ('rf2', 300, 'roomfloor'), ('rf3', 400, 'roomfloor'), ('rf4', 400, 'roomfloor'), ('rf5', 500, 'roomfloor'),
  ('rf6', 400, 'roomfloor'), ('rw2', 300, 'roomwall'), ('rw3', 300, 'roomwall'), ('rw4', 400, 'roomwall'), ('rw5', 400, 'roomwall'), ('rw6', 300, 'roomwall');

-- 가진 가구(계정). 같은 가구는 20개까지, 바닥 · 벽지는 하나
create table public.user_furniture (
  user_id uuid not null references auth.users(id) on delete cascade,
  item text not null references public.furniture_items(item),
  qty integer not null check (qty between 1 and 20),
  primary key (user_id, item)
);
alter table public.user_furniture enable row level security;

-- 놓은 가구(집). x · y는 방 판(2400 × 1800)에서 가구 바닥 가운데. pet: 친구 자리에 둔 내 드래곤 · 신수(user_pets.pet)
create table public.house_furniture (
  id bigint generated always as identity primary key,
  house text not null references public.house_leases(house) on delete cascade,
  item text not null references public.furniture_items(item),
  x integer not null,
  y integer not null,
  pet text
);
create index house_furniture_house on public.house_furniture(house);
alter table public.house_furniture enable row level security;

-- 방 바닥 · 벽지: 0 그 집의 옛 무늬 · 1 기본 · 2~6 산 것
alter table public.house_leases add column room_floor smallint not null default 1 check (room_floor between 0 and 6);
alter table public.house_leases add column room_wall smallint not null default 1 check (room_wall between 0 and 6);

-- 방 하나의 모습(누구나 본다): 바닥 · 벽지 · 놓인 가구. 빈 집이면 null
create or replace function public.furniture_room(p_house text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('house', l.house, 'mine', l.owner = (select auth.uid()), 'grade', l.grade, 'floor', l.room_floor, 'wall', l.room_wall,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'item', f.item, 'x', f.x, 'y', f.y, 'petId', f.pet,
        'pet', (select public.house_pet_tag(u.pet, u.stage, u.awake_mins) from public.user_pets u where u.user_id = l.owner and u.pet = f.pet)) order by f.id)
      from public.house_furniture f where f.house = l.house), '[]'::jsonb))
  from public.house_leases l
  where l.house = p_house and (select auth.uid()) is not null and public.game_open_for_me();
$$;

-- 내 가구: 잔액 · 가진 것 · 놓은 수(내 집 전부) · 내 드래곤 · 신수(친구 자리 고르기용)
create or replace function public.furniture_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 마을이에요.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'balance', (select coalesce(sum(amount), 0) from public.footprints where user_id = uid),
    'owned', coalesce((select jsonb_object_agg(o.item, o.qty) from public.user_furniture o where o.user_id = uid), '{}'::jsonb),
    'used', coalesce((select jsonb_object_agg(t.item, t.n) from (
      select f.item, count(*) n from public.house_furniture f join public.house_leases l on l.house = f.house where l.owner = uid group by f.item) t), '{}'::jsonb),
    'pets', coalesce((
      select jsonb_agg(jsonb_build_object('id', u.pet, 'tag', public.house_pet_tag(u.pet, u.stage, u.awake_mins)) order by u.obtained_at)
        from public.user_pets u where u.user_id = uid), '[]'::jsonb)
  );
end;
$$;

-- p_do: buy 사기(p_item) · place 놓기(p_house, p_item, p_x, p_y) · move 옮기기(p_house, p_id, p_x, p_y) · remove 치우기(p_house, p_id)
--       skin 바닥 · 벽지 바꾸기(p_house, p_item = rf0~6 · rw0~6) · pet 친구 자리에 친구 두기(p_house, p_id, p_pet, 빈 글은 비우기)
create or replace function public.furniture_act(p_do text, p_item text default null, p_house text default null, p_x integer default null, p_y integer default null, p_id bigint default null, p_pet text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); l public.house_leases; it public.furniture_items; bal integer; q integer; n integer; hw integer; hh integer; k text;
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 마을이에요.' using errcode = '42501';
  end if;
  if p_do is null or p_do not in ('buy', 'place', 'move', 'remove', 'skin', 'pet') then
    raise exception '다시 해 주세요.' using errcode = '22023';
  end if;
  -- 같은 사람의 요청을 한 줄로 세운다(집 요청과 같은 자물쇠)
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 211));

  if p_do = 'buy' then
    select * into it from public.furniture_items where item = p_item;
    if it.item is null then raise exception '없는 가구예요.' using errcode = 'P0001'; end if;
    select qty into q from public.user_furniture where user_id = uid and item = p_item;
    if it.kind in ('roomfloor', 'roomwall') and coalesce(q, 0) >= 1 then raise exception '이미 갖고 있어요.' using errcode = 'P0001'; end if;
    if coalesce(q, 0) >= 20 then raise exception '같은 가구는 20개까지 가질 수 있어요.' using errcode = 'P0001'; end if;
    select coalesce(sum(amount), 0) into bal from public.footprints where user_id = uid;
    if bal < it.price then raise exception '발자국이 %개 모자라요.', it.price - bal using errcode = 'P0001'; end if;
    -- 발자국 기록 이름은 60자까지(footprints_ref_check)이고 house_charge가 39자를 붙이므로 짧게 쓴다(2026-12-18 운영에서 긴 이름 가구가 막혀 고침)
    perform public.house_charge(uid, it.price, 'fur:' || p_item);
    insert into public.user_furniture(user_id, item, qty) values (uid, p_item, 1) on conflict (user_id, item) do update set qty = public.user_furniture.qty + 1;
    return jsonb_build_object('state', public.furniture_state(), 'room', null);
  end if;

  select * into l from public.house_leases where house = p_house for update;
  if l.house is null or l.owner <> uid then raise exception '내 집이 아니에요.' using errcode = 'P0001'; end if;
  hw := (array[900, 1200, 1500, 1900, 2400])[l.grade]; hh := (array[600, 750, 900, 1100, 1350])[l.grade];

  if p_do = 'skin' then
    if p_item is null or p_item !~ '^r[fw][0-6]$' then raise exception '다시 골라 주세요.' using errcode = 'P0001'; end if;
    n := substr(p_item, 3)::integer;
    if n >= 2 and not exists (select 1 from public.user_furniture where user_id = uid and item = p_item) then
      raise exception '아직 갖고 있지 않아요.' using errcode = 'P0001';
    end if;
    if p_item like 'rf%' then update public.house_leases set room_floor = n where house = p_house;
    else update public.house_leases set room_wall = n where house = p_house; end if;
  elsif p_do = 'remove' then
    delete from public.house_furniture where id = p_id and house = p_house;
  elsif p_do = 'pet' then
    select item into k from public.house_furniture where id = p_id and house = p_house;
    if k is null or k not in ('pet-bed', 'pet-house', 'dragon-nest', 'spirit-altar') then raise exception '친구가 머무는 자리가 아니에요.' using errcode = 'P0001'; end if;
    if coalesce(p_pet, '') <> '' and not exists (select 1 from public.user_pets u where u.user_id = uid and u.pet = p_pet) then
      raise exception '친구를 다시 골라 주세요.' using errcode = 'P0001';
    end if;
    -- 한 친구는 한 자리에만: 이 집의 다른 자리에 있었으면 거기서 뺀다
    if coalesce(p_pet, '') <> '' then update public.house_furniture set pet = null where house = p_house and pet = p_pet and id <> p_id; end if;
    update public.house_furniture set pet = nullif(p_pet, '') where id = p_id;
  else
    if p_do = 'place' then
      select * into it from public.furniture_items where item = p_item and kind in ('floor', 'rug', 'wall');
      if it.item is null then raise exception '없는 가구예요.' using errcode = 'P0001'; end if;
    else
      select i.* into it from public.furniture_items i join public.house_furniture f on f.item = i.item where f.id = p_id and f.house = p_house;
      if it.item is null then raise exception '이미 치운 가구예요.' using errcode = 'P0001'; end if;
    end if;
    if p_x is null or p_y is null or p_x < 1200 - hw / 2 or p_x > 1200 + hw / 2
      or (it.kind = 'wall' and (p_y < 1640 - hh - 260 or p_y > 1640 - hh + 10))
      -- 상판 위 작은 물건(lib/space/furniture.ts TABLETOP)은 바닥 위쪽 끝보다 240까지 위(책상 · 책장 상판)에 놓일 수 있다(2026-12-18 사용자 「책상위에 컴터가 올라가게」)
      or (it.kind <> 'wall' and (p_y < 1640 - hh - case when it.item = any (array['laptop', 'monitor-dual', 'desk-lamp', 'globe', 'book-stack', 'tea-set', 'coffee-machine', 'snack-bowl', 'candle', 'lantern', 'mood-lamp', 'pot-small', 'pot-cactus', 'flower-vase', 'bonsai', 'mushroom-pot', 'record-player', 'plush-bear', 'f-crystal', 'f-spellbook', 'basket', 'chest']) then 240 else 0 end or p_y > 1640)) then
      raise exception '방 안에 놓아 주세요.' using errcode = 'P0001';
    end if;
    if p_do = 'move' then
      update public.house_furniture set x = p_x, y = p_y where id = p_id;
    else
      select count(*) into n from public.house_furniture where house = p_house;
      if n >= (array[10, 18, 28, 40, 60])[l.grade] then raise exception '이 등급에서는 %개까지 놓을 수 있어요.', (array[10, 18, 28, 40, 60])[l.grade] using errcode = 'P0001'; end if;
      select coalesce(qty, 0) into q from public.user_furniture where user_id = uid and item = p_item;
      select count(*) into n from public.house_furniture f join public.house_leases h on h.house = f.house where h.owner = uid and f.item = p_item;
      if coalesce(q, 0) <= n then raise exception '남은 것이 없어요. 하나 더 사거나 놓인 것을 옮겨 주세요.' using errcode = 'P0001'; end if;
      insert into public.house_furniture(house, item, x, y) values (p_house, p_item, p_x, p_y);
    end if;
  end if;
  return jsonb_build_object('state', public.furniture_state(), 'room', public.furniture_room(p_house));
end;
$$;

revoke all on table public.furniture_items, public.user_furniture, public.house_furniture from public, anon, authenticated;
revoke all on function public.furniture_room(text) from public, anon;
revoke all on function public.furniture_state() from public, anon;
revoke all on function public.furniture_act(text, text, text, integer, integer, bigint, text) from public, anon;
grant execute on function public.furniture_room(text) to authenticated;
grant execute on function public.furniture_state() to authenticated;
grant execute on function public.furniture_act(text, text, text, integer, integer, bigint, text) to authenticated;
commit;
