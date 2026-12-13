-- GAME-166p: administrators choose a real blessing for free from My Appearance.
-- Zero-value records are permitted only for spirit selection; all other ledger rules remain.
begin;
alter table public.footprints drop constraint footprints_amount_check;
alter table public.footprints add constraint footprints_amount_check check (
  amount between -10000 and 1000 and (amount <> 0 or (kind = 'shop' and ref ~ '^spirit:(wood|fire|earth|metal|water):[a-f0-9-]{36}$'))
);

create or replace function public.my_spirit_blessing() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); latest public.footprints; today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if uid is null or not public.game_open_for_me() then
    raise exception '아직 들어갈 수 없는 공방이에요.' using errcode = '42501';
  end if;
  select * into latest from public.footprints
    where user_id = uid and kind = 'shop' and ref like 'spirit:%' order by id desc limit 1;
  return jsonb_build_object(
    'element', case when latest.id is not null then split_part(latest.ref, ':', 2) end,
    'revision', coalesce(latest.id, 0),
    'balance', (select coalesce(sum(amount), 0) from public.footprints where user_id = uid),
    'firstCost', case when public.has_role('admin') then 0 else 300 end, 'changeCost', case when public.has_role('admin') then 0 else 200 end,
    'received', coalesce((
      select jsonb_agg(jsonb_build_object('element', s.element, 'expiresAt', s.expires_at, 'from', coalesce(p.display_name, '이름 없음')) order by s.expires_at desc)
        from public.spirit_shares s left join public.profiles p on p.id = s.giver
       where s.taker = uid and s.state = 'done' and s.expires_at > now()), '[]'::jsonb),
    'shareLeft', 3 - (select count(*) from public.spirit_shares where giver = uid and state = 'done' and day = today)
  );
end;
$$;

create or replace function public.buy_spirit_blessing(p_element text, p_revision bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); state jsonb; cost integer; bal integer; revision bigint;
begin
  if uid is null or not public.game_open_for_me() or not public.fantasy_open_for_me() then
    raise exception '아직 들어갈 수 없는 공방이에요.' using errcode = '42501';
  end if;
  if p_element is null or p_element not in ('wood', 'fire', 'earth', 'metal', 'water') or p_revision is null or p_revision < 0 then
    raise exception '가호를 다시 확인해 주세요.' using errcode = '22023';
  end if;
  -- Serialize requests for this member. Same-result retries are free.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 166));
  state := public.my_spirit_blessing();
  revision := (state->>'revision')::bigint;
  if state->>'element' = p_element then return state; end if;
  if revision <> p_revision then
    raise exception '가호가 이미 바뀌었어요. 다시 확인해 주세요.' using errcode = '40001';
  end if;
  cost := case when public.has_role('admin') then 0 else (state->>case when revision = 0 then 'firstCost' else 'changeCost' end)::integer end;
  bal := (state->>'balance')::integer;
  if cost > 0 and bal < cost then raise exception '발자국이 %개 모자라요.', cost - bal using errcode = 'P0001'; end if;
  insert into public.footprints(user_id, kind, ref, amount, day)
    values (uid, 'shop', 'spirit:' || p_element || ':' || gen_random_uuid(), -cost, (now() at time zone 'Asia/Seoul')::date)
    returning id into revision;
  return state || jsonb_build_object('element', p_element, 'revision', revision, 'balance', bal - cost);
end;
$$;


commit;
