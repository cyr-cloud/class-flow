-- PRAC-04: 로그인 회원용 문제 풀이. 검토용 초안이며 자동 적용하지 않는다.
begin;

create function public.practice_train_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); bonus boolean; eligible boolean;
begin
  if uid is null then raise exception '아직 쓸 수 없어요.' using errcode = '42501'; end if;
  eligible := coalesce(public.game_open_for_me(), false);
  bonus := eligible and coalesce(public.my_village_character(uid) between 17 and 32, false);
  return jsonb_build_object(
    'today', public.footprints_today(uid),
    'cap', case when eligible then 1000 else 0 end,
    'bonus', bonus,
    'problems', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'chapter', p.chapter, 'title', p.title, 'story', p.story, 'blankCode', p.blank_code, 'blankCount', jsonb_array_length(p.blanks),
        'lineCode', p.line_code, 'starter', p.starter, 'expected', p.expected,
        'done', coalesce((select jsonb_agg(jsonb_build_object('stage', g.stage, 'revealed', g.revealed, 'owed', eligible and g.gained = 0 and not g.revealed) order by g.stage)
                            from public.train_progress g where g.user_id = uid and g.problem_id = p.id), '[]'::jsonb)
      ) order by p.sort) from public.train_problems p where p.status = 'on'), '[]'::jsonb));
end;
$$;

create function public.practice_train_submit(p_problem text, p_stage integer, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); today date := (now() at time zone 'Asia/Seoul')::date; p public.train_problems;
  wrong integer[] := '{}'; good boolean; had boolean; bonus boolean; eligible boolean; got integer; give integer := 0; i integer;
begin
  if uid is null then raise exception '아직 쓸 수 없어요.' using errcode = '42501'; end if;
  if p_stage is null or p_stage not between 1 and 3 then raise exception '없는 단계예요.' using errcode = '22023'; end if;
  select * into p from public.train_problems where id = p_problem and status = 'on';
  if p.id is null then raise exception '없는 문제예요.' using errcode = '22023'; end if;
  if not public.train_open(uid, p.id, p_stage) then raise exception '앞 단계를 먼저 풀어 주세요.' using errcode = '22023'; end if;
  if p_stage = 1 then
    if jsonb_typeof(p_answer) is distinct from 'array' or jsonb_array_length(p_answer) <> jsonb_array_length(p.blanks) then raise exception '빈칸을 모두 채워 주세요.' using errcode = '22023'; end if;
    for i in 0 .. jsonb_array_length(p.blanks) - 1 loop
      if jsonb_typeof(p_answer -> i) is distinct from 'string' or length(p_answer ->> i) > 200 or not exists (select 1 from jsonb_array_elements_text(p.blanks -> i) a where public.train_norm(a) = public.train_norm(p_answer ->> i)) then
        wrong := wrong || (i + 1);
      end if;
    end loop;
    good := cardinality(wrong) = 0;
  else
    if jsonb_typeof(p_answer) is distinct from 'object' or jsonb_typeof(p_answer -> 'output') is distinct from 'string' or length(p_answer ->> 'output') > 5000 then raise exception '코드를 실행한 결과가 필요해요.' using errcode = '22023'; end if;
    good := public.train_out(p_answer ->> 'output') = public.train_out(p.expected);
  end if;
  eligible := coalesce(public.game_open_for_me(), false);
  bonus := eligible and coalesce(public.my_village_character(uid) between 17 and 32, false);
  if good then
    perform pg_advisory_xact_lock(hashtextextended('train:' || uid::text || ':' || today::text, 0));
    -- 이미 받았거나 정답을 본 단계만 「이미 푼 단계」. 하루 1000에 막혀 0으로 남은 단계는 다시 받을 수 있다
    had := exists (select 1 from public.train_progress where user_id = uid and problem_id = p.id and stage = p_stage and (not eligible or gained > 0 or revealed));
    if not had then
      got := null;
      if eligible then
      insert into public.footprints(user_id, kind, ref, amount, day)
        values (uid, 'quiz', 'train:' || p.id || ':' || p_stage, public.train_reward(p_stage) * (case when bonus then 2 else 1 end), today)
        on conflict do nothing returning amount into got;
      end if;
      give := coalesce(got, 0); -- 하루 1000(0030)에 걸리면 남은 만큼만, 다 찼으면 0
      insert into public.train_progress(user_id, problem_id, stage, gained) values (uid, p.id, p_stage, give)
        on conflict (user_id, problem_id, stage) do update set gained = excluded.gained, at = now()
        where public.train_progress.gained = 0 and not public.train_progress.revealed;
    end if;
  end if;
  return jsonb_build_object('correct', good, 'wrong', to_jsonb(wrong), 'gained', give, 'already', coalesce(had, false),
    'today', public.footprints_today(uid), 'cap', case when eligible then 1000 else 0 end, 'bonus', bonus);
end;
$$;

create function public.practice_train_reveal(p_problem text, p_stage integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); p public.train_problems;
begin
  if uid is null then raise exception '아직 쓸 수 없어요.' using errcode = '42501'; end if;
  if p_stage is null or p_stage not between 1 and 3 then raise exception '없는 단계예요.' using errcode = '22023'; end if;
  select * into p from public.train_problems where id = p_problem and status = 'on';
  if p.id is null then raise exception '없는 문제예요.' using errcode = '22023'; end if;
  if not public.train_open(uid, p.id, p_stage) then raise exception '앞 단계를 먼저 풀어 주세요.' using errcode = '22023'; end if;
  insert into public.train_progress(user_id, problem_id, stage, revealed) values (uid, p.id, p_stage, true) on conflict do nothing;
  return case p_stage
    when 1 then jsonb_build_object('blanks', (select jsonb_agg(b -> 0) from jsonb_array_elements(p.blanks) b))
    when 2 then jsonb_build_object('line', p.line_answer)
    else jsonb_build_object('code', p.solution) end;
end;
$$;

revoke all on function public.practice_train_list(), public.practice_train_submit(text, integer, jsonb), public.practice_train_reveal(text, integer) from public, anon;
grant execute on function public.practice_train_list(), public.practice_train_submit(text, integer, jsonb), public.practice_train_reveal(text, integer) to authenticated;

commit;
