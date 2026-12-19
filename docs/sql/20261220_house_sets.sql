-- GAME-212 세트 가구 · 바닥 · 벽지 더하기 (2026-12-19)
-- 사용자 「세트 느낌이 나는 컬렉션도 있음좋겠어」「세트 구성을 더 많이 해봐」「10개씩 말고 더 늘려」「바닥이랑 벽지도 이쁜거 더 마니 만들구」
-- 세트 8개 × 40개 = 가구 320개(lib/space/furniture.ts set) · 바닥 rf7~14 · 벽지 rw7~14. 세트를 다 모으면 칭호(lib/space/titles.ts set*).
-- 먼저 20261218_house_furniture.sql · _tabletop.sql이 있어야 한다. 되돌리기: 20261220_house_sets.rollback.sql
begin;

insert into public.furniture_items(item, price, kind) values
  ('sw-bed', 1200, 'floor'), ('sw-sofa', 1100, 'floor'), ('sw-table', 600, 'floor'), ('sw-desk', 800, 'floor'), ('sw-chair', 400, 'floor'), ('sw-shelf', 900, 'floor'),
  ('sw-dresser', 800, 'floor'), ('sw-lamp', 500, 'floor'), ('sw-rug', 700, 'rug'), ('sw-wall', 500, 'wall'), ('sw-armchair', 700, 'floor'), ('sw-nightstand', 400, 'floor'),
  ('sw-wardrobe', 1000, 'floor'), ('sw-plant', 300, 'floor'), ('sw-clock', 400, 'wall'), ('sw-tlamp', 300, 'floor'), ('sp-bed', 1200, 'floor'), ('sp-sofa', 1100, 'floor'),
  ('sp-table', 600, 'floor'), ('sp-desk', 800, 'floor'), ('sp-chair', 400, 'floor'), ('sp-shelf', 900, 'floor'), ('sp-dresser', 800, 'floor'), ('sp-lamp', 500, 'floor'),
  ('sp-rug', 700, 'rug'), ('sp-wall', 500, 'wall'), ('sp-armchair', 700, 'floor'), ('sp-nightstand', 400, 'floor'), ('sp-wardrobe', 1000, 'floor'), ('sp-plant', 300, 'floor'),
  ('sp-clock', 400, 'wall'), ('sp-tlamp', 300, 'floor'), ('sc-bed', 1200, 'floor'), ('sc-sofa', 1100, 'floor'), ('sc-table', 600, 'floor'), ('sc-desk', 800, 'floor'),
  ('sc-chair', 400, 'floor'), ('sc-shelf', 900, 'floor'), ('sc-dresser', 800, 'floor'), ('sc-lamp', 500, 'floor'), ('sc-rug', 700, 'rug'), ('sc-wall', 500, 'wall'),
  ('sc-armchair', 700, 'floor'), ('sc-nightstand', 400, 'floor'), ('sc-wardrobe', 1000, 'floor'), ('sc-plant', 300, 'floor'), ('sc-clock', 400, 'wall'), ('sc-tlamp', 300, 'floor'),
  ('sf-bed', 1200, 'floor'), ('sf-sofa', 1100, 'floor'), ('sf-table', 600, 'floor'), ('sf-desk', 800, 'floor'), ('sf-chair', 400, 'floor'), ('sf-shelf', 900, 'floor'),
  ('sf-dresser', 800, 'floor'), ('sf-lamp', 500, 'floor'), ('sf-rug', 700, 'rug'), ('sf-wall', 500, 'wall'), ('sf-armchair', 700, 'floor'), ('sf-nightstand', 400, 'floor'),
  ('sf-wardrobe', 1000, 'floor'), ('sf-plant', 300, 'floor'), ('sf-clock', 400, 'wall'), ('sf-tlamp', 300, 'floor'), ('sm-bed', 1200, 'floor'), ('sm-sofa', 1100, 'floor'),
  ('sm-table', 600, 'floor'), ('sm-desk', 800, 'floor'), ('sm-chair', 400, 'floor'), ('sm-shelf', 900, 'floor'), ('sm-dresser', 800, 'floor'), ('sm-lamp', 500, 'floor'),
  ('sm-rug', 700, 'rug'), ('sm-wall', 500, 'wall'), ('sm-armchair', 700, 'floor'), ('sm-nightstand', 400, 'floor'), ('sm-wardrobe', 1000, 'floor'), ('sm-plant', 300, 'floor'),
  ('sm-clock', 400, 'wall'), ('sm-tlamp', 300, 'floor'), ('ss-bed', 1200, 'floor'), ('ss-sofa', 1100, 'floor'), ('ss-table', 600, 'floor'), ('ss-desk', 800, 'floor'),
  ('ss-chair', 400, 'floor'), ('ss-shelf', 900, 'floor'), ('ss-dresser', 800, 'floor'), ('ss-lamp', 500, 'floor'), ('ss-rug', 700, 'rug'), ('ss-wall', 500, 'wall'),
  ('ss-armchair', 700, 'floor'), ('ss-nightstand', 400, 'floor'), ('ss-wardrobe', 1000, 'floor'), ('ss-plant', 300, 'floor'), ('ss-clock', 400, 'wall'), ('ss-tlamp', 300, 'floor'),
  ('sk-bed', 1200, 'floor'), ('sk-sofa', 1100, 'floor'), ('sk-table', 600, 'floor'), ('sk-desk', 800, 'floor'), ('sk-chair', 400, 'floor'), ('sk-shelf', 900, 'floor'),
  ('sk-dresser', 800, 'floor'), ('sk-lamp', 500, 'floor'), ('sk-rug', 700, 'rug'), ('sk-wall', 500, 'wall'), ('sk-armchair', 700, 'floor'), ('sk-nightstand', 400, 'floor'),
  ('sk-wardrobe', 1000, 'floor'), ('sk-plant', 300, 'floor'), ('sk-clock', 400, 'wall'), ('sk-tlamp', 300, 'floor'), ('sj-bed', 1200, 'floor'), ('sj-sofa', 1100, 'floor'),
  ('sj-table', 600, 'floor'), ('sj-desk', 800, 'floor'), ('sj-chair', 400, 'floor'), ('sj-shelf', 900, 'floor'), ('sj-dresser', 800, 'floor'), ('sj-lamp', 500, 'floor'),
  ('sj-rug', 700, 'rug'), ('sj-wall', 500, 'wall'), ('sj-armchair', 700, 'floor'), ('sj-nightstand', 400, 'floor'), ('sj-wardrobe', 1000, 'floor'), ('sj-plant', 300, 'floor'),
  ('sj-clock', 400, 'wall'), ('sj-tlamp', 300, 'floor'),
  ('sw-sofa3', 1400, 'floor'), ('sw-dtable', 900, 'floor'), ('sw-dchair', 400, 'floor'), ('sw-stool', 250, 'floor'), ('sw-bench', 500, 'floor'), ('sw-ottoman', 300, 'floor'), ('sw-sidetable', 400, 'floor'), ('sw-tvstand', 900, 'floor'), ('sw-fridge', 1000, 'floor'), ('sw-counter', 900, 'floor'), ('sw-stove', 900, 'floor'), ('sw-cabinet', 1000, 'floor'), ('sw-vanity', 900, 'floor'), ('sw-screen', 700, 'floor'), ('sw-coatrack', 300, 'floor'), ('sw-fireplace', 1500, 'floor'), ('sw-plant2', 200, 'floor'), ('sw-vase', 200, 'floor'), ('sw-toybox', 500, 'floor'), ('sw-rug2', 400, 'rug'), ('sw-window', 700, 'wall'), ('sw-wshelf', 400, 'wall'), ('sw-frame', 400, 'wall'), ('sw-garland', 300, 'wall'), ('sp-sofa3', 1400, 'floor'), ('sp-dtable', 900, 'floor'), ('sp-dchair', 400, 'floor'), ('sp-stool', 250, 'floor'), ('sp-bench', 500, 'floor'), ('sp-ottoman', 300, 'floor'), ('sp-sidetable', 400, 'floor'), ('sp-tvstand', 900, 'floor'), ('sp-fridge', 1000, 'floor'), ('sp-counter', 900, 'floor'), ('sp-stove', 900, 'floor'), ('sp-cabinet', 1000, 'floor'), ('sp-vanity', 900, 'floor'), ('sp-screen', 700, 'floor'), ('sp-coatrack', 300, 'floor'), ('sp-fireplace', 1500, 'floor'), ('sp-plant2', 200, 'floor'), ('sp-vase', 200, 'floor'), ('sp-toybox', 500, 'floor'), ('sp-rug2', 400, 'rug'), ('sp-window', 700, 'wall'), ('sp-wshelf', 400, 'wall'), ('sp-frame', 400, 'wall'), ('sp-garland', 300, 'wall'), ('sc-sofa3', 1400, 'floor'), ('sc-dtable', 900, 'floor'), ('sc-dchair', 400, 'floor'), ('sc-stool', 250, 'floor'), ('sc-bench', 500, 'floor'), ('sc-ottoman', 300, 'floor'), ('sc-sidetable', 400, 'floor'), ('sc-tvstand', 900, 'floor'), ('sc-fridge', 1000, 'floor'), ('sc-counter', 900, 'floor'), ('sc-stove', 900, 'floor'), ('sc-cabinet', 1000, 'floor'), ('sc-vanity', 900, 'floor'), ('sc-screen', 700, 'floor'), ('sc-coatrack', 300, 'floor'), ('sc-fireplace', 1500, 'floor'), ('sc-plant2', 200, 'floor'), ('sc-vase', 200, 'floor'), ('sc-toybox', 500, 'floor'), ('sc-rug2', 400, 'rug'), ('sc-window', 700, 'wall'), ('sc-wshelf', 400, 'wall'), ('sc-frame', 400, 'wall'), ('sc-garland', 300, 'wall'), ('sf-sofa3', 1400, 'floor'), ('sf-dtable', 900, 'floor'), ('sf-dchair', 400, 'floor'), ('sf-stool', 250, 'floor'), ('sf-bench', 500, 'floor'), ('sf-ottoman', 300, 'floor'), ('sf-sidetable', 400, 'floor'), ('sf-tvstand', 900, 'floor'), ('sf-fridge', 1000, 'floor'), ('sf-counter', 900, 'floor'), ('sf-stove', 900, 'floor'), ('sf-cabinet', 1000, 'floor'), ('sf-vanity', 900, 'floor'), ('sf-screen', 700, 'floor'), ('sf-coatrack', 300, 'floor'), ('sf-fireplace', 1500, 'floor'), ('sf-plant2', 200, 'floor'), ('sf-vase', 200, 'floor'), ('sf-toybox', 500, 'floor'), ('sf-rug2', 400, 'rug'), ('sf-window', 700, 'wall'), ('sf-wshelf', 400, 'wall'), ('sf-frame', 400, 'wall'), ('sf-garland', 300, 'wall'), ('sm-sofa3', 1400, 'floor'), ('sm-dtable', 900, 'floor'), ('sm-dchair', 400, 'floor'), ('sm-stool', 250, 'floor'), ('sm-bench', 500, 'floor'), ('sm-ottoman', 300, 'floor'), ('sm-sidetable', 400, 'floor'), ('sm-tvstand', 900, 'floor'), ('sm-fridge', 1000, 'floor'), ('sm-counter', 900, 'floor'), ('sm-stove', 900, 'floor'), ('sm-cabinet', 1000, 'floor'), ('sm-vanity', 900, 'floor'), ('sm-screen', 700, 'floor'), ('sm-coatrack', 300, 'floor'), ('sm-fireplace', 1500, 'floor'), ('sm-plant2', 200, 'floor'), ('sm-vase', 200, 'floor'), ('sm-toybox', 500, 'floor'), ('sm-rug2', 400, 'rug'), ('sm-window', 700, 'wall'), ('sm-wshelf', 400, 'wall'), ('sm-frame', 400, 'wall'), ('sm-garland', 300, 'wall'), ('ss-sofa3', 1400, 'floor'), ('ss-dtable', 900, 'floor'), ('ss-dchair', 400, 'floor'), ('ss-stool', 250, 'floor'), ('ss-bench', 500, 'floor'), ('ss-ottoman', 300, 'floor'), ('ss-sidetable', 400, 'floor'), ('ss-tvstand', 900, 'floor'), ('ss-fridge', 1000, 'floor'), ('ss-counter', 900, 'floor'), ('ss-stove', 900, 'floor'), ('ss-cabinet', 1000, 'floor'), ('ss-vanity', 900, 'floor'), ('ss-screen', 700, 'floor'), ('ss-coatrack', 300, 'floor'), ('ss-fireplace', 1500, 'floor'), ('ss-plant2', 200, 'floor'), ('ss-vase', 200, 'floor'), ('ss-toybox', 500, 'floor'), ('ss-rug2', 400, 'rug'), ('ss-window', 700, 'wall'), ('ss-wshelf', 400, 'wall'), ('ss-frame', 400, 'wall'), ('ss-garland', 300, 'wall'), ('sk-sofa3', 1400, 'floor'), ('sk-dtable', 900, 'floor'), ('sk-dchair', 400, 'floor'), ('sk-stool', 250, 'floor'), ('sk-bench', 500, 'floor'), ('sk-ottoman', 300, 'floor'), ('sk-sidetable', 400, 'floor'), ('sk-tvstand', 900, 'floor'), ('sk-fridge', 1000, 'floor'), ('sk-counter', 900, 'floor'), ('sk-stove', 900, 'floor'), ('sk-cabinet', 1000, 'floor'), ('sk-vanity', 900, 'floor'), ('sk-screen', 700, 'floor'), ('sk-coatrack', 300, 'floor'), ('sk-fireplace', 1500, 'floor'), ('sk-plant2', 200, 'floor'), ('sk-vase', 200, 'floor'), ('sk-toybox', 500, 'floor'), ('sk-rug2', 400, 'rug'), ('sk-window', 700, 'wall'), ('sk-wshelf', 400, 'wall'), ('sk-frame', 400, 'wall'), ('sk-garland', 300, 'wall'), ('sj-sofa3', 1400, 'floor'), ('sj-dtable', 900, 'floor'), ('sj-dchair', 400, 'floor'), ('sj-stool', 250, 'floor'), ('sj-bench', 500, 'floor'), ('sj-ottoman', 300, 'floor'), ('sj-sidetable', 400, 'floor'), ('sj-tvstand', 900, 'floor'), ('sj-fridge', 1000, 'floor'), ('sj-counter', 900, 'floor'), ('sj-stove', 900, 'floor'), ('sj-cabinet', 1000, 'floor'), ('sj-vanity', 900, 'floor'), ('sj-screen', 700, 'floor'), ('sj-coatrack', 300, 'floor'), ('sj-fireplace', 1500, 'floor'), ('sj-plant2', 200, 'floor'), ('sj-vase', 200, 'floor'), ('sj-toybox', 500, 'floor'), ('sj-rug2', 400, 'rug'), ('sj-window', 700, 'wall'), ('sj-wshelf', 400, 'wall'), ('sj-frame', 400, 'wall'), ('sj-garland', 300, 'wall'), ('rf7', 300, 'roomfloor'), ('rf8', 400, 'roomfloor'), ('rf9', 500, 'roomfloor'), ('rf10', 400, 'roomfloor'),
  ('rf11', 400, 'roomfloor'), ('rf12', 500, 'roomfloor'), ('rf13', 400, 'roomfloor'), ('rf14', 400, 'roomfloor'), ('rw7', 400, 'roomwall'), ('rw8', 300, 'roomwall'),
  ('rw9', 500, 'roomwall'), ('rw10', 400, 'roomwall'), ('rw11', 300, 'roomwall'), ('rw12', 500, 'roomwall'), ('rw13', 400, 'roomwall'), ('rw14', 500, 'roomwall')
on conflict (item) do update set price = excluded.price, kind = excluded.kind;

-- 바닥 · 벽지 번호 0~14
alter table public.house_leases drop constraint if exists house_leases_room_floor_check;
alter table public.house_leases drop constraint if exists house_leases_room_wall_check;
alter table public.house_leases add constraint house_leases_room_floor_check check (room_floor between 0 and 14);
alter table public.house_leases add constraint house_leases_room_wall_check check (room_wall between 0 and 14);

-- furniture_act: 바닥 · 벽지 번호 14까지 · 세트 탁상 조명도 상판 위에 놓인다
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
    if p_item is null or p_item !~ '^r[fw]([0-9]|1[0-4])$' then raise exception '다시 골라 주세요.' using errcode = 'P0001'; end if;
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
      or (it.kind <> 'wall' and (p_y < 1640 - hh - case when it.item = any (array['laptop', 'monitor-dual', 'desk-lamp', 'globe', 'book-stack', 'tea-set', 'coffee-machine', 'snack-bowl', 'candle', 'lantern', 'mood-lamp', 'pot-small', 'pot-cactus', 'flower-vase', 'bonsai', 'mushroom-pot', 'record-player', 'plush-bear', 'f-crystal', 'f-spellbook', 'basket', 'chest', 'sw-tlamp', 'sp-tlamp', 'sc-tlamp', 'sf-tlamp', 'sm-tlamp', 'ss-tlamp', 'sk-tlamp', 'sj-tlamp', 'sw-plant2', 'sp-plant2', 'sc-plant2', 'sf-plant2', 'sm-plant2', 'ss-plant2', 'sk-plant2', 'sj-plant2', 'sw-vase', 'sp-vase', 'sc-vase', 'sf-vase', 'sm-vase', 'ss-vase', 'sk-vase', 'sj-vase']) then 240 else 0 end or p_y > 1640)) then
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

-- 칭호 기록: 세트마다 가진 가지 수(set*) · 40개를 다 모은 세트 수(setall)
create or replace function public.my_house_titles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'home', (select coalesce(max(grade), 0) from public.house_leases where owner = auth.uid() and paid_until > now()),
    'house', (select (exists (select 1 from public.house_leases where owner = auth.uid()) or exists (select 1 from public.house_evictions where owner = auth.uid()))::int),
    'houses', (select count(*) from public.house_leases where owner = auth.uid() and paid_until > now()),
    'rent', greatest((select coalesce(max(weeks), 0) from public.house_leases where owner = auth.uid()), (select coalesce(max(weeks), 0) from public.house_evictions where owner = auth.uid())),
    'lord', (select count(*) from public.house_leases where owner = auth.uid() and paid_until > now() and grade = 5 and house like 'm%'),
    'keeper', (select count(*) from public.house_leases where owner = auth.uid() and paid_until > now() and grade = 5 and house like 'f%'),
    'setw', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'sw-%'),
    'setp', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'sp-%'),
    'setc', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'sc-%'),
    'setf', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'sf-%'),
    'setm', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'sm-%'),
    'sets', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'ss-%'),
    'setk', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'sk-%'),
    'setj', (select count(*) from public.user_furniture where user_id = auth.uid() and item like 'sj-%'),
    'setall', (select count(*) from (select left(item, 2) from public.user_furniture where user_id = auth.uid() and item ~ '^s[wpcfmskj]-' group by 1 having count(*) >= 40) t));
$$;
revoke all on function public.my_house_titles() from public, anon;
grant execute on function public.my_house_titles() to authenticated;

commit;
