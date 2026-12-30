-- CLS-139 수업이 끝난 뒤 참여 보상: 발자국 (2026-12-30)
-- 사용자 「해당 일자 수업 끝난후 참여한 학생들로 뒤에 뽑기 사이트 연결해주거나 발자국 보상을 주거나 중에 선택하게 하자」
-- 강사가 차시마다 한 번 정한다(금액 고정). 누가 참여했는지는 클래스플로우 서버가 수업 기록에서 확인해 넘긴다 — service_role만 부를 수 있다.
-- 되돌리기: 20261230_class_day_rewards.rollback.sql (이미 준 발자국은 남는다)
begin;
create table public.class_day_rewards (
  day_id uuid primary key references public.class_days(id) on delete cascade,
  code text not null check (code ~ '^[a-z0-9]{8,16}$'),
  amount integer not null check (amount in (10, 30, 50, 100)),
  given_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.class_day_reward_claims (
  day_id uuid not null references public.class_day_rewards(day_id) on delete cascade,
  responder_id text not null check (responder_id ~ '^[A-Za-z0-9_-]{1,100}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (day_id, responder_id),
  unique (day_id, user_id)
);
alter table public.class_day_rewards enable row level security;
alter table public.class_day_reward_claims enable row level security;
revoke all on public.class_day_rewards, public.class_day_reward_claims from anon, authenticated;
grant select, insert on public.class_day_rewards to service_role;
grant select on public.class_day_reward_claims to service_role;

-- p_people: [{"user": uuid, "responder": text}] — 참여가 확인된 짝만. 돌려주는 값은 이번에 새로 받은 사람 수
create function public.pay_day_reward(p_day uuid, p_people jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare pay integer; p record; n integer := 0;
begin
  select amount into pay from public.class_day_rewards where day_id = p_day;
  if pay is null or jsonb_typeof(p_people) <> 'array' or jsonb_array_length(p_people) > 2000 then return 0; end if;
  for p in select (e->>'user')::uuid as uid, e->>'responder' as responder from jsonb_array_elements(p_people) e loop
    insert into public.class_day_reward_claims(day_id, responder_id, user_id) values (p_day, p.responder, p.uid) on conflict do nothing;
    if found then
      insert into public.footprints(user_id, kind, ref, amount, day)
        values (p.uid, 'class', 'day:' || p_day, pay, (now() at time zone 'Asia/Seoul')::date) on conflict (user_id, kind, ref) do nothing;
      if found then n := n + 1; end if;
    end if;
  end loop;
  return n;
end;
$$;
revoke all on function public.pay_day_reward(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.pay_day_reward(uuid, jsonb) to service_role;
commit;
