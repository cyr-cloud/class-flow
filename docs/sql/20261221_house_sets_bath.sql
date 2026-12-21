-- GAME-212 세트 화장실 · 주방 가구 + 친구 자리(2026-12-21)
-- 사용자 「화장실 · 주방 가구 시안」 → 「이대로, 7세트도」, 「왜 펫 쿠션이랑 드래곤 데리고올수있는 가구는 없어?」 → 「방석 + 둥지 둘」
-- 세트 8개 × 10개 = 80개 추가(세트당 50개). 세트 칭호는 50개를 모아야 한다(2026-12-21 운영엔 세트를 다 모은 사람이 없어 빼앗기는 칭호 없음).
-- 친구 자리: 세트 방석(-petbed) · 큰 둥지(-nest)에도 친구를 둘 수 있다.
-- 되돌리기: 20261221_house_sets_bath.rollback.sql

insert into public.furniture_items(item, price, kind) values
  ('sw-bathtub', 1200, 'floor'), ('sw-toilet', 500, 'floor'), ('sw-washstand', 700, 'floor'), ('sw-towelshelf', 500, 'floor'), ('sw-towelstand', 300, 'floor'), ('sw-bathmat', 300, 'rug'),
  ('sw-island', 1000, 'floor'), ('sw-hutch', 900, 'floor'), ('sw-petbed', 600, 'rug'), ('sw-nest', 2200, 'rug'), ('sp-bathtub', 1200, 'floor'), ('sp-toilet', 500, 'floor'),
  ('sp-washstand', 700, 'floor'), ('sp-towelshelf', 500, 'floor'), ('sp-towelstand', 300, 'floor'), ('sp-bathmat', 300, 'rug'), ('sp-island', 1000, 'floor'), ('sp-hutch', 900, 'floor'),
  ('sp-petbed', 600, 'rug'), ('sp-nest', 2200, 'rug'), ('sc-bathtub', 1200, 'floor'), ('sc-toilet', 500, 'floor'), ('sc-washstand', 700, 'floor'), ('sc-towelshelf', 500, 'floor'),
  ('sc-towelstand', 300, 'floor'), ('sc-bathmat', 300, 'rug'), ('sc-island', 1000, 'floor'), ('sc-hutch', 900, 'floor'), ('sc-petbed', 600, 'rug'), ('sc-nest', 2200, 'rug'),
  ('sf-bathtub', 1200, 'floor'), ('sf-toilet', 500, 'floor'), ('sf-washstand', 700, 'floor'), ('sf-towelshelf', 500, 'floor'), ('sf-towelstand', 300, 'floor'), ('sf-bathmat', 300, 'rug'),
  ('sf-island', 1000, 'floor'), ('sf-hutch', 900, 'floor'), ('sf-petbed', 600, 'rug'), ('sf-nest', 2200, 'rug'), ('sm-bathtub', 1200, 'floor'), ('sm-toilet', 500, 'floor'),
  ('sm-washstand', 700, 'floor'), ('sm-towelshelf', 500, 'floor'), ('sm-towelstand', 300, 'floor'), ('sm-bathmat', 300, 'rug'), ('sm-island', 1000, 'floor'), ('sm-hutch', 900, 'floor'),
  ('sm-petbed', 600, 'rug'), ('sm-nest', 2200, 'rug'), ('ss-bathtub', 1200, 'floor'), ('ss-toilet', 500, 'floor'), ('ss-washstand', 700, 'floor'), ('ss-towelshelf', 500, 'floor'),
  ('ss-towelstand', 300, 'floor'), ('ss-bathmat', 300, 'rug'), ('ss-island', 1000, 'floor'), ('ss-hutch', 900, 'floor'), ('ss-petbed', 600, 'rug'), ('ss-nest', 2200, 'rug'),
  ('sk-bathtub', 1200, 'floor'), ('sk-toilet', 500, 'floor'), ('sk-washstand', 700, 'floor'), ('sk-towelshelf', 500, 'floor'), ('sk-towelstand', 300, 'floor'), ('sk-bathmat', 300, 'rug'),
  ('sk-island', 1000, 'floor'), ('sk-hutch', 900, 'floor'), ('sk-petbed', 600, 'rug'), ('sk-nest', 2200, 'rug'), ('sj-bathtub', 1200, 'floor'), ('sj-toilet', 500, 'floor'),
  ('sj-washstand', 700, 'floor'), ('sj-towelshelf', 500, 'floor'), ('sj-towelstand', 300, 'floor'), ('sj-bathmat', 300, 'rug'), ('sj-island', 1000, 'floor'), ('sj-hutch', 900, 'floor'),
  ('sj-petbed', 600, 'rug'), ('sj-nest', 2200, 'rug')
on conflict (item) do update set price = excluded.price, kind = excluded.kind;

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
    if k is null or (k not in ('pet-bed', 'pet-house', 'dragon-nest', 'spirit-altar') and k !~ '^s[wpcfmskj]-(petbed|nest)$') then raise exception '친구가 머무는 자리가 아니에요.' using errcode = 'P0001'; end if;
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
    'setall', (select count(*) from (select left(item, 2) from public.user_furniture where user_id = auth.uid() and item ~ '^s[wpcfmskj]-' group by 1 having count(*) >= 50) t));
$$;
revoke all on function public.my_house_titles() from public, anon;
grant execute on function public.my_house_titles() to authenticated;
