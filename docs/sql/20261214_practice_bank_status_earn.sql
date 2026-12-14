-- 빈칸 놀이터 문제마다 받을 발자국 표시(PRAC-18, 2026-12-14 사용자 「각 문제마다 몇 발자국을 주는 건지 정확히 표시해주면 좋겠어」).
-- practice_bank_status에 'earn'(문제·단계마다 발자국 상태)만 덧붙인다. 지급 규칙(practice_bank_submit)은 바꾸지 않는다.
--   got = 받음 · revealed = 정답을 봐서 0 · lost = 고르기 첫 시도에 틀려 0 · solved = 풀었지만 0(하루 한도·마을 회원 아닐 때)
-- 상태를 정하는 조건은 practice_bank_submit의 had 조건과 같다. 되돌리기: 20261214_practice_bank_status_earn.rollback.sql
create or replace function public.practice_bank_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); eligible boolean; bonus boolean;
begin
  if uid is null then raise exception '로그인이 필요해요.' using errcode = '42501'; end if;
  eligible := coalesce(public.game_open_for_me(), false);
  bonus := eligible and coalesce(public.my_village_character(uid) between 17 and 32, false);
  return jsonb_build_object('today', public.footprints_today(uid), 'cap', case when eligible then 1000 else 0 end, 'bonus', bonus,
    'done', coalesce((select jsonb_agg(jsonb_build_object('problem', g.problem_id, 'stage', g.stage, 'revealed', g.revealed and not g.solved))
      from public.practice_bank_progress g where g.user_id = uid and (g.solved or g.revealed)), '[]'::jsonb),
    'earn', coalesce((select jsonb_agg(jsonb_build_object('problem', g.problem_id, 'stage', g.stage, 'state',
        case when g.gained > 0 then 'got' when g.revealed then 'revealed' when g.tries > 0 and k.kind = 'pick' then 'lost' else 'solved' end))
      from public.practice_bank_progress g join public.practice_bank_keys k on k.problem_id = g.problem_id and k.stage = g.stage
      where g.user_id = uid and (g.solved or g.revealed or g.gained > 0 or (g.tries > 0 and k.kind = 'pick'))), '[]'::jsonb));
end;
$$;
