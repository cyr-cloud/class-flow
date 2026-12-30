-- CLS-139 되돌리기. 이미 준 발자국은 장부에 남는다.
begin;
drop function if exists public.pay_day_reward(uuid, jsonb);
drop table if exists public.class_day_reward_claims, public.class_day_rewards;
commit;
