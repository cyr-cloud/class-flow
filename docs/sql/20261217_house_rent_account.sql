-- GAME-211 · LEGAL-33: 탈퇴할 때 집 기록도 지운다.
--
-- 왜: 집 표 세 개는 auth.users가 지워지면 함께 지워진다(on delete cascade). 그런데 delete_my_account()에는
--     「유코스토어 주문이 있어 계정은 남기고 ClassFlow 기록만 지우는」 갈래가 있고, 그 갈래는 표를 하나씩 직접 지운다.
--     집 표가 거기 없으면 탈퇴한 사람의 집 · 인사말 · 퇴거 기록이 남는다.
--
-- 주의: 이 파일은 함수 전체를 다시 만든다. 본문은 yuco-store 202612170050_village_guestbook.sql의 것에 집 세 줄만 더한 것이다.
--       적용하기 전에 그 뒤로 delete_my_account를 다시 만든 마이그레이션이 있는지 꼭 확인하고, 있으면 그 최신 본문에 집 세 줄을 옮겨 적는다.
--       20261217_house_rent.sql · 20261218_house_furniture.sql을 먼저 적용한 뒤에 적용한다. 2026-12-17 현재 개발 · 운영 DB 어디에도 적용하지 않았다.

begin;

create or replace function public.delete_my_account() returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception '로그인이 필요해요.' using errcode = '42501'; end if;
  if exists (select 1 from public.orders where user_id = uid) or exists (select 1 from public.entitlements where user_id = uid) then
    delete from public.posts where user_id = uid;
    delete from public.comments where user_id = uid;
    delete from public.post_likes where user_id = uid;
    delete from public.reports where reporter_id = uid;
    delete from public.user_consents where user_id = uid and product = 'classflow';
    delete from public.user_characters where user_id = uid;
    delete from public.user_notices where user_id = uid;
    delete from public.user_avatars where user_id = uid;
    delete from public.user_space_steps where user_id = uid;
    delete from public.footprints where user_id = uid;
    delete from public.quiz_days where user_id = uid;
    delete from public.office_quiz_days where user_id = uid;
    delete from public.medieval_quiz_days where user_id = uid;
    delete from public.fantasy_quiz_days where user_id = uid;
    delete from public.quiz_rights where user_id = uid;
    delete from public.feedback where user_id = uid;
    delete from public.xmas_boxes where user_id = uid;
    delete from public.user_pets where user_id = uid;
    delete from public.ox_answers where user_id = uid;
    delete from public.train_progress where user_id = uid;
    delete from public.village_photos where user_id = uid;
    delete from public.village_photo_reports where reporter_id = uid;
    delete from public.village_guestbook where user_id = uid;
    delete from public.village_comments where user_id = uid;
    delete from public.village_likes where user_id = uid;
    delete from public.village_text_reports where reporter_id = uid;
    -- 집 분양(GAME-211, LEGAL-33): 계정이 남는 탈퇴에서도 집 · 인사말 · 퇴거 기록 · 신고를 지운다
    delete from public.house_greet_reports where reporter_id = uid;
    -- 가구(GAME-212): 놓은 가구는 집과 함께 지워지고(house_furniture → house_leases on delete cascade), 가진 가구는 여기서 지운다
    delete from public.user_furniture where user_id = uid;
    delete from public.house_leases where owner = uid;
    delete from public.house_evictions where owner = uid;
    update public.ox_rounds set king = null where king = uid;
    update public.duels set p1 = null, tries1 = '{}' where p1 = uid;
    update public.duels set p2 = null, tries2 = '{}' where p2 = uid;
    update public.village_catches set user_id = null where user_id = uid;
    update public.footprint_gifts set giver = null where giver = uid;
    update public.footprint_gifts set taker = null where taker = uid;
    return 'classflow_only';
  end if;
  update public.duels set tries1 = '{}' where p1 = uid;
  update public.duels set tries2 = '{}' where p2 = uid;
  delete from auth.users where id = uid;
  return 'deleted';
end;
$$;

commit;
