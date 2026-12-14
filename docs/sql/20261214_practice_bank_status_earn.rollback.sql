-- PRAC-18 되돌리기: practice_bank_status를 earn 없는 원래 모양(20261214_practice_bank_footprints.sql)으로
create or replace function public.practice_bank_status() returns jsonb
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
