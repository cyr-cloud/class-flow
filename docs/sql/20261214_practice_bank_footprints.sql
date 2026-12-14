-- PRAC-11: 빈칸 놀이터 모든 열린 문제에 발자국(훈련장 규칙). 2026-12-14 사용자 카드 「훈련장 규칙대로 구현」.
-- 고르기·빈칸 1개(고르기는 처음 한 번에 맞혔을 때만), 코드 단계 2/4/8개(train_reward). 마을 자격 없는 회원·정답 본 단계는 0.
-- 같은 문제·단계는 한 번만(footprints unique(user_id, kind, ref) + 진도 기본키), kind='quiz'라 훈련장과 하루 1000(footprint_daily_cap) 공유,
-- 중세 왕국 캐릭터 2배도 훈련장과 같다. 개발 DB(yuco-store-dev)에 먼저 적용. 되돌리기: 20261214_practice_bank_footprints.rollback.sql
--
-- 정답 키(practice_bank_keys)는 이 파일에 없다. scripts/sync-practice-keys.mjs가 서버 전용 JSON에서 만들어 바로 DB에 넣는다(파일로 남기지 않음).
-- 앱 서버가 먼저 TS로 채점(틀린 칸·안내·해설)하고, 같은 답으로 이 함수를 불러 DB가 다시 채점한 뒤 발자국을 준다.
-- 브라우저에서 이 함수를 직접 불러도 DB가 키로 채점하므로 정답이 아니면 발자국이 없다.
-- 2·3단계 코드는 훈련장처럼 브라우저 출력만 비교한다(출력 예시가 화면에 보이므로 훈련장과 같은 수준의 방어: 단계 순서·하루 1000·한 번만).
begin;

create table public.practice_bank_keys (
  problem_id text not null,
  stage smallint not null check (stage between 1 and 3),
  kind text not null check (kind in ('pick', 'fill', 'blanks', 'output')),
  answer jsonb not null,  -- pick: [정답 번호…] · fill: [[허용 답…]…] · blanks: ["빈칸 답"…] · output: "출력 예시"
  primary key (problem_id, stage)
);
alter table public.practice_bank_keys enable row level security;  -- 정책 없음: 누구도 직접 읽지 못한다
revoke all on table public.practice_bank_keys from public, anon, authenticated;

create table public.practice_bank_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  problem_id text not null,
  stage smallint not null check (stage between 1 and 3),
  solved boolean not null default false,
  revealed boolean not null default false,
  tries integer not null default 0,   -- 고르기에서 틀린 횟수(처음 한 번에 맞혔을 때만 발자국)
  gained integer not null default 0,
  at timestamptz not null default now(),
  primary key (user_id, problem_id, stage)
);
alter table public.practice_bank_progress enable row level security;
revoke all on table public.practice_bank_progress from public, anon, authenticated;
grant select on table public.practice_bank_progress to authenticated;
create policy practice_bank_progress_own on public.practice_bank_progress for select to authenticated using (user_id = (select auth.uid()));

-- 출력 비교: 줄바꿈 통일 · 줄 끝 공백과 마지막 빈 줄은 보지 않는다(lib/practice/grade.ts normalizeOutput과 같다)
create function public.practice_out(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(coalesce((select string_agg(regexp_replace(l, '\s+$', ''), E'\n' order by n)
    from unnest(string_to_array(regexp_replace(coalesce(t, ''), E'\r\n?', E'\n', 'g'), E'\n')) with ordinality as x(l, n)), ''), E'\n+$', '');
$$;

create function public.practice_bank_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); eligible boolean; bonus boolean;
begin
  if uid is null then raise exception '로그인이 필요해요.' using errcode = '42501'; end if;
  eligible := coalesce(public.game_open_for_me(), false);
  bonus := eligible and coalesce(public.my_village_character(uid) between 17 and 32, false);
  return jsonb_build_object('today', public.footprints_today(uid), 'cap', case when eligible then 1000 else 0 end, 'bonus', bonus,
    'done', coalesce((select jsonb_agg(jsonb_build_object('problem', g.problem_id, 'stage', g.stage, 'revealed', g.revealed and not g.solved))
      from public.practice_bank_progress g where g.user_id = uid and (g.solved or g.revealed)), '[]'::jsonb));
end;
$$;

create function public.practice_bank_submit(p_problem text, p_stage integer, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); today date := (now() at time zone 'Asia/Seoul')::date; k public.practice_bank_keys;
  good boolean; had boolean := false; open boolean; eligible boolean; bonus boolean; got integer; give integer := 0; amt integer; i integer;
begin
  if uid is null then raise exception '로그인이 필요해요.' using errcode = '42501'; end if;
  if p_stage is null or p_stage not between 1 and 3 then raise exception '없는 단계예요.' using errcode = '22023'; end if;
  select * into k from public.practice_bank_keys where problem_id = p_problem and stage = p_stage;
  if k.problem_id is null then raise exception '없는 문제예요.' using errcode = '22023'; end if;

  if k.kind = 'pick' then
    good := jsonb_typeof(p_answer) = 'array' and jsonb_array_length(p_answer) <= 20
      and (select coalesce(array_agg(distinct v::int order by v::int), '{}') from jsonb_array_elements_text(p_answer) v where v ~ '^\d{1,2}$')
        = (select array_agg(v::int order by v::int) from jsonb_array_elements_text(k.answer) v)
      and (select count(*) from jsonb_array_elements_text(p_answer) v where v !~ '^\d{1,2}$') = 0;
  elsif k.kind in ('fill', 'blanks') then
    if jsonb_typeof(p_answer) is distinct from 'array' or jsonb_array_length(p_answer) <> jsonb_array_length(k.answer) then
      good := false;
    else
      good := true;
      for i in 0 .. jsonb_array_length(k.answer) - 1 loop
        if jsonb_typeof(p_answer -> i) is distinct from 'string' or length(p_answer ->> i) > 200 then good := false;
        elsif k.kind = 'fill' then  -- 공백을 모두 빼고 대소문자 무시, 허용 답 가운데 하나(lib/practice/bank.ts loose)
          if not exists (select 1 from jsonb_array_elements_text(k.answer -> i) a where lower(regexp_replace(a, '\s', '', 'g')) = lower(regexp_replace(p_answer ->> i, '\s', '', 'g'))) then good := false; end if;
        else  -- 앞뒤 공백만 무시하고 글자 그대로(lib/practice/grade.ts wrongBlanks)
          if btrim(p_answer ->> i, E' \t\r\n') <> btrim(k.answer ->> i, E' \t\r\n') then good := false; end if;
        end if;
      end loop;
    end if;
  else
    if jsonb_typeof(p_answer) is distinct from 'object' or jsonb_typeof(p_answer -> 'output') is distinct from 'string' or length(p_answer ->> 'output') > 20000 then
      raise exception '코드를 실행한 결과가 필요해요.' using errcode = '22023';
    end if;
    good := public.practice_out(p_answer ->> 'output') = public.practice_out(k.answer #>> '{}');
  end if;

  eligible := coalesce(public.game_open_for_me(), false);
  bonus := eligible and coalesce(public.my_village_character(uid) between 17 and 32, false);
  perform pg_advisory_xact_lock(hashtextextended('practice:' || uid::text || ':' || today::text, 0));

  if not good then
    if k.kind = 'pick' then  -- 고르기는 틀린 횟수를 남긴다(보기를 하나씩 눌러 보는 것 막기)
      insert into public.practice_bank_progress(user_id, problem_id, stage, tries) values (uid, p_problem, p_stage, 1)
        on conflict (user_id, problem_id, stage) do update set tries = public.practice_bank_progress.tries + 1;
    end if;
  else
    -- 앞 단계를 풀거나 정답을 본 뒤에만 다음 단계 발자국(훈련장 train_open과 같다). 순서가 안 맞으면 기록 없이 0
    open := p_stage = 1 or exists (select 1 from public.practice_bank_progress where user_id = uid and problem_id = p_problem and stage = p_stage - 1 and (solved or revealed));
    if open then
      -- 이미 받았거나 정답을 봤거나(고르기는 한 번이라도 틀렸으면) 받지 않는다. 하루 1000에 막혀 0으로 남은 단계는 다시 받을 수 있다
      had := exists (select 1 from public.practice_bank_progress where user_id = uid and problem_id = p_problem and stage = p_stage
        and (gained > 0 or revealed or (k.kind = 'pick' and tries > 0) or (solved and not eligible)));
      if not had and eligible then
        amt := case when k.kind in ('pick', 'fill') then 1 else public.train_reward(p_stage) end * (case when bonus then 2 else 1 end);
        insert into public.footprints(user_id, kind, ref, amount, day)
          values (uid, 'quiz', 'practice:' || p_problem || ':' || p_stage, amt, today)
          on conflict do nothing returning amount into got;
        give := coalesce(got, 0);
      end if;
      insert into public.practice_bank_progress(user_id, problem_id, stage, solved, gained) values (uid, p_problem, p_stage, true, give)
        on conflict (user_id, problem_id, stage) do update set solved = true, gained = greatest(public.practice_bank_progress.gained, excluded.gained), at = now();
    end if;
  end if;
  return jsonb_build_object('correct', good, 'gained', give, 'already', had, 'order', coalesce(open, true),
    'today', public.footprints_today(uid), 'cap', case when eligible then 1000 else 0 end, 'bonus', bonus);
end;
$$;

create function public.practice_bank_reveal(p_problem text, p_stage integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception '로그인이 필요해요.' using errcode = '42501'; end if;
  if p_stage is null or p_stage not between 1 and 3 then raise exception '없는 단계예요.' using errcode = '22023'; end if;
  if not exists (select 1 from public.practice_bank_keys where problem_id = p_problem and stage = p_stage) then raise exception '없는 문제예요.' using errcode = '22023'; end if;
  -- 이미 푼 단계는 그대로, 아직 안 푼 단계만 「정답 봄」(그 뒤에 맞혀도 0)
  insert into public.practice_bank_progress(user_id, problem_id, stage, revealed) values (uid, p_problem, p_stage, true)
    on conflict (user_id, problem_id, stage) do update set revealed = true where not public.practice_bank_progress.solved;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.practice_out(text), public.practice_bank_status(), public.practice_bank_submit(text, integer, jsonb), public.practice_bank_reveal(text, integer) from public, anon;
revoke all on function public.practice_out(text) from authenticated;
grant execute on function public.practice_bank_status(), public.practice_bank_submit(text, integer, jsonb), public.practice_bank_reveal(text, integer) to authenticated;

commit;
