-- PRAC-30 (2026-12-16 사용자 「파이썬 훈련장 외에는 두 배 안 되도록 수정해」)
-- 문제은행·자료실·프롬프트 과목(practice_bank_submit)은 중세 캐릭터 2배 없이 기본 수만 준다. 훈련 문제(train_submit·practice_train_submit)는 그대로 2배.
-- 이미 2배로 받은 발자국은 건드리지 않는다(소급 없음). 되돌리기: 20261216_practice_bank_no_bonus.rollback.sql
begin;
CREATE OR REPLACE FUNCTION public.practice_bank_submit(p_problem text, p_stage integer, p_answer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$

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

        -- 2배는 파이썬 훈련 문제(practice_train_submit)에만. 여기(문제은행·자료실·프롬프트 과목)는 1배(PRAC-30). bonus는 「2배 대상인 사람인가」로만 돌려준다
        amt := case when k.kind in ('pick', 'fill') then 1 else public.train_reward(p_stage) end;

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

$function$;
commit;
