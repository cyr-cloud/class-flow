-- 드래곤 경마장 결과 창: 아직 못 본 결과 · 봤다고 표시하기 (클래스플로우 GAME-221, 2026-12-18 사용자
-- 「드래곤 경마장 돈 걸어놓고 창 닫으면 왜 알림창 안떠? 경기 시작되면 내가 땄는지 잃었는지 가운데 창 뜨면서 알려줘야지」「다른데 가있어도 떠야함 이건」).
-- dragon_bets.seen: 이 판의 결과 창을 봤는지. 이미 정산된 판은 본 것으로 두어 옛 결과가 한꺼번에 뜨지 않게 한다.
-- dragon_race에 p_race 인자와 p_do 'seen'을 더하고, 돌려주는 값에 unseen(정산됐지만 못 본 내 판, 최근 하루 · 다섯 개)을 더한다.
-- 그 밖의 동작(판 · 배당 · 정산 · 걸기 · 취소)은 202612160003과 같다.
begin;

alter table public.dragon_bets add column seen boolean not null default false;
update public.dragon_bets set seen = true where paid;
create index dragon_bets_unseen on public.dragon_bets (user_id) where paid and not seen;

drop function public.dragon_race(text, integer, integer, text);

create function public.dragon_race(p_do text default 'state', p_dragon integer default null, p_amount integer default null, p_kind text default 'win', p_race bigint default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  t numeric := extract(epoch from clock_timestamp());
  rid bigint; s integer; race public.dragon_races; b record; bal integer; pay integer; mine public.dragon_bets; last jsonb := null; unseen jsonb; today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if uid is null or not public.game_open_for_me() then raise exception '아직 쓸 수 없어요.' using errcode = '42501'; end if;
  if p_do not in ('state', 'bet', 'cancel', 'seen') then raise exception '알 수 없는 요청이에요.' using errcode = 'P0001'; end if;
  rid := floor(t / 300); s := floor(t - rid * 300);
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 202));
  perform public.dragon_race_make(rid);
  select * into race from public.dragon_races where id = rid;

  -- 끝난 판 정산(지난 판 전부 + 이번 판이 결승선을 지났으면 이번 판도)
  for b in select d.race_id, d.dragon, d.amount, d.kind, r.odds, r.place_odds, r.finish from public.dragon_bets d join public.dragon_races r on r.id = d.race_id
            where d.user_id = uid and not d.paid and (d.race_id < rid or s >= 290) order by d.race_id loop
    pay := case
      when b.kind = 'place' and b.dragon in (b.finish[1], b.finish[2], b.finish[3]) then floor(b.amount * b.place_odds[b.dragon])::integer
      when b.kind = 'win' and b.finish[1] = b.dragon then floor(b.amount * b.odds[b.dragon])::integer
      else 0 end;
    if pay > 0 then
      insert into public.footprints(user_id, kind, ref, amount, day) values (uid, 'race', 'win:' || b.race_id, pay, today) on conflict (user_id, kind, ref) do nothing;
    end if;
    update public.dragon_bets set paid = true, won = pay where race_id = b.race_id and user_id = uid;
  end loop;

  -- 걸기 취소: 마감 전에만. 건 발자국을 그대로 돌려주고(장부의 걸기 줄을 지운다) 다시 걸 수 있다
  if p_do = 'cancel' then
    if s >= 225 then raise exception '마감된 뒤에는 취소할 수 없어요.' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.dragon_bets where race_id = rid and user_id = uid and not paid) then raise exception '이번 판에 건 것이 없어요.' using errcode = 'P0001'; end if;
    delete from public.dragon_bets where race_id = rid and user_id = uid;
    delete from public.footprints where user_id = uid and kind = 'race' and ref = 'bet:' || rid;
  end if;

  if p_do = 'bet' then
    if s >= 225 then raise exception '이번 판은 마감됐어요. 다음 판에 걸어 주세요.' using errcode = 'P0001'; end if;
    if p_dragon is null or p_dragon < 1 or p_dragon > 6 then raise exception '드래곤을 골라 주세요.' using errcode = 'P0001'; end if;
    if p_kind is null or p_kind not in ('win', 'place') then raise exception '거는 방법을 골라 주세요.' using errcode = 'P0001'; end if;
    if p_kind = 'place' and race.place_odds is null then raise exception '3등 안에 들기는 다음 판부터 걸 수 있어요.' using errcode = 'P0001'; end if;
    if p_amount is null or p_amount < 10 then raise exception '발자국은 10개부터 걸 수 있어요.' using errcode = 'P0001'; end if;
    if exists (select 1 from public.dragon_bets where race_id = rid and user_id = uid) then raise exception '이번 판에는 이미 걸었어요.' using errcode = 'P0001'; end if;
    select coalesce(sum(amount), 0) into bal from public.footprints where user_id = uid;
    if bal < p_amount then raise exception '발자국이 % 개 모자라요.', p_amount - bal using errcode = 'P0001'; end if;
    insert into public.footprints(user_id, kind, ref, amount, day) values (uid, 'race', 'bet:' || rid, -p_amount, today);
    insert into public.dragon_bets(race_id, user_id, dragon, amount, kind) values (rid, uid, p_dragon, p_amount, p_kind);
  end if;

  -- 결과 창을 봤다(GAME-221): 그 판(없으면 끝난 내 판 전부)을 본 것으로 한다. 같은 결과 창이 다른 화면 · 기기에서 다시 뜨지 않게
  if p_do = 'seen' then
    update public.dragon_bets set seen = true where user_id = uid and not seen and (race_id = p_race or (p_race is null and paid));
  end if;

  select * into mine from public.dragon_bets where race_id = rid and user_id = uid;
  -- 정산됐지만 아직 결과 창을 못 본 내 판(최근 하루 · 최근 것부터 다섯)
  select coalesce(jsonb_agg(x.v order by x.race_id desc), '[]'::jsonb) into unseen from (
    select d.race_id, jsonb_build_object('race', d.race_id, 'dragon', d.dragon, 'amount', d.amount, 'kind', d.kind, 'won', d.won, 'winner', r.finish[1], 'rank', array_position(r.finish, d.dragon)) as v
      from public.dragon_bets d join public.dragon_races r on r.id = d.race_id
     where d.user_id = uid and d.paid and not d.seen and d.race_id > rid - 288
     order by d.race_id desc limit 5) x;
  select coalesce(sum(amount), 0) into bal from public.footprints where user_id = uid;
  -- 가장 최근에 끝난 내 판(결과 알림용). rank = 내가 건 드래곤이 들어온 등수
  select jsonb_build_object('race', d.race_id, 'dragon', d.dragon, 'amount', d.amount, 'kind', d.kind, 'won', d.won, 'winner', r.finish[1], 'rank', array_position(r.finish, d.dragon)) into last
    from public.dragon_bets d join public.dragon_races r on r.id = d.race_id
   where d.user_id = uid and d.paid order by d.race_id desc limit 1;

  return jsonb_build_object(
    'race', rid, 'at', s, 'period', 300, 'close', 225, 'start', 255, 'end', 290,
    'odds', to_jsonb(race.odds),
    'place', case when race.place_odds is null then null else to_jsonb(race.place_odds) end,
    -- 순서는 걸기가 마감된 뒤(출발)부터만 알려 준다
    'finish', case when s >= 255 then to_jsonb(race.finish) else null end,
    'bets', (select coalesce(jsonb_object_agg(x.dragon, x.n), '{}'::jsonb) from (select dragon, count(*) as n from public.dragon_bets where race_id = rid group by dragon) x),
    -- 누가 어디에 걸었나(드래곤 번호 → [{ name, kind }], 먼저 건 순서)
    'who', (select coalesce(jsonb_object_agg(x.dragon, x.list), '{}'::jsonb) from (
              select d.dragon, jsonb_agg(jsonb_build_object('name', coalesce(p.display_name, '이름 없음'), 'kind', d.kind) order by d.created_at) as list
                from public.dragon_bets d left join public.profiles p on p.id = d.user_id where d.race_id = rid group by d.dragon) x),
    -- 드래곤마다 지금까지 1등 한 횟수(끝난 판만) · 끝난 판 수
    'wins', (select jsonb_agg((select count(*) from public.dragon_races r where r.id < rid and r.finish[1] = n) order by n) from generate_series(1, 6) n),
    'races', (select count(*) from public.dragon_races r where r.id < rid),
    'mine', case when mine.race_id is null then null else jsonb_build_object('dragon', mine.dragon, 'amount', mine.amount, 'kind', mine.kind, 'paid', mine.paid, 'won', mine.won) end,
    'last', last,
    'unseen', unseen,
    'balance', bal);
end $$;

revoke all on function public.dragon_race(text, integer, integer, text, bigint) from public, anon;
grant execute on function public.dragon_race(text, integer, integer, text, bigint) to authenticated;

commit;
