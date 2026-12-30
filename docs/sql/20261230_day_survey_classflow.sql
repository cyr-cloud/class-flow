-- CLS-130 사후 설문에 클래스플로우 문항 2개, 설문 결과 페이지 (2026-12-30)
-- 사용자 「클래스플로우로 수업한 경험이 어땠는지(선형배율)」 「이런게 있으면 좋겠다는 기능 적기」 「설문결과도 그래프 그려서」
-- 예전 화면(7칸)이 보낸 답도 그대로 받는다. 되돌리기: 20261230_day_survey_classflow.rollback.sql
begin;
alter table public.class_day_survey_answers
  add column if not exists tool_rating smallint check (tool_rating between 1 and 10),
  add column if not exists wish text not null default '' check (char_length(wish) <= 1000);

create or replace function public.submit_day_survey(p_day uuid, p_rating integer, p_helpful text, p_improve text, p_next text, p_email text, p_news boolean, p_tool_rating integer, p_wish text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  new_id := public.submit_day_survey(p_day, p_rating, p_helpful, p_improve, p_next, p_email, p_news);
  if new_id is not null then
    update public.class_day_survey_answers set tool_rating = p_tool_rating, wish = left(btrim(coalesce(p_wish, '')), 1000) where id = new_id;
  end if;
  return new_id;
end;
$$;

-- 결과 페이지: 이메일과 소식 받기는 돌려주지 않는다. 볼 수 있는 사람인지는 앱 서버가 먼저 확인한다
create or replace function public.day_survey_results(p_day uuid)
returns table (rating integer, tool_rating integer, helpful text, improve text, next_topic text, wish text)
language sql stable security definer set search_path = '' as $$
  select a.rating::integer, a.tool_rating::integer, a.helpful, a.improve, a.next_topic, a.wish
    from public.class_day_survey_answers a where a.day_id = p_day order by a.created_at desc limit 1000;
$$;

revoke all on function public.submit_day_survey(uuid, integer, text, text, text, text, boolean, integer, text), public.day_survey_results(uuid) from public, anon, authenticated;
grant execute on function public.submit_day_survey(uuid, integer, text, text, text, text, boolean, integer, text) to anon, authenticated, service_role;
grant execute on function public.day_survey_results(uuid) to service_role;
commit;
notify pgrst, 'reload schema';
select count(*) as cols from information_schema.columns where table_schema = 'public' and table_name = 'class_day_survey_answers' and column_name in ('tool_rating','wish');
