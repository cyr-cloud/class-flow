-- 빈칸 놀이터 오답 노트(PRAC-17, 2026-12-14 사용자 「틀린 문제만 따로 모아놓는 오답노트 같은 것도 있으면 좋겠어」)
-- 계정마다 틀린 문제·단계를 남긴다. 채점은 앱(서버)이 하고, 결과에 따라 practice_mistake_note를 부른다.
-- 훈련장(마을) 함수·train_progress·practice_bank_progress는 바꾸지 않는다. 발자국과 무관(이 표는 지급에 쓰지 않는다).
-- 되돌리기: 20261214_practice_mistakes.rollback.sql

create table if not exists public.practice_mistakes (
  user_id uuid not null references auth.users(id) on delete cascade,
  problem_id text not null check (problem_id ~ '^(PB-\d{3}|TR-\d{3}|LB-[0-9a-f]{10})$'),
  stage smallint not null check (stage between 1 and 3),
  wrong integer not null default 0,
  revealed boolean not null default false,
  last_wrong_at timestamptz not null default now(),
  fixed_at timestamptz,
  primary key (user_id, problem_id, stage)
);
alter table public.practice_mistakes enable row level security;
revoke all on public.practice_mistakes from anon, authenticated;
grant select on public.practice_mistakes to authenticated;
drop policy if exists practice_mistakes_select_own on public.practice_mistakes;
create policy practice_mistakes_select_own on public.practice_mistakes for select to authenticated using (user_id = auth.uid());

-- p_event: wrong(틀림) · reveal(정답 봄) · right(맞힘 → 오답이 있었으면 「다시 맞힘」)
create or replace function public.practice_mistake_note(p_problem text, p_stage integer, p_event text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception '로그인이 필요해요.' using errcode = '42501'; end if;
  if p_problem is null or p_problem !~ '^(PB-\d{3}|TR-\d{3}|LB-[0-9a-f]{10})$' or p_stage not between 1 and 3 then
    raise exception '잘못된 요청입니다.' using errcode = '22023';
  end if;
  if p_event = 'wrong' then
    insert into public.practice_mistakes(user_id, problem_id, stage, wrong) values (uid, p_problem, p_stage, 1)
      on conflict (user_id, problem_id, stage) do update set wrong = public.practice_mistakes.wrong + 1, last_wrong_at = now(), fixed_at = null;
  elsif p_event = 'reveal' then
    insert into public.practice_mistakes(user_id, problem_id, stage, revealed) values (uid, p_problem, p_stage, true)
      on conflict (user_id, problem_id, stage) do update set revealed = true, last_wrong_at = now(), fixed_at = null;
  elsif p_event = 'right' then
    update public.practice_mistakes set fixed_at = now() where user_id = uid and problem_id = p_problem and stage = p_stage and fixed_at is null;
  else
    raise exception '잘못된 요청입니다.' using errcode = '22023';
  end if;
end $$;

create or replace function public.practice_mistake_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('problem', problem_id, 'stage', stage, 'wrong', wrong, 'revealed', revealed,
    'lastWrongAt', last_wrong_at, 'fixedAt', fixed_at) order by last_wrong_at desc), '[]'::jsonb)
  from public.practice_mistakes where user_id = auth.uid();
$$;

revoke all on function public.practice_mistake_note(text, integer, text) from public, anon;
revoke all on function public.practice_mistake_list() from public, anon;
grant execute on function public.practice_mistake_note(text, integer, text) to authenticated;
grant execute on function public.practice_mistake_list() to authenticated;
