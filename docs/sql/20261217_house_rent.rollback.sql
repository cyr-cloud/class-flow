-- GAME-211 되돌리기. 입주 기록이 모두 사라진다(낸 발자국 내역은 footprints에 남는다)
begin;
drop function if exists public.my_house_titles();
drop function if exists public.house_act(text, text, integer, text[], text);
drop function if exists public.house_act(text, text, integer, text[]);
drop function if exists public.house_act(text, text, integer);
drop function if exists public.house_state();
drop function if exists public.house_settle();
drop function if exists public.house_yard(uuid, text[]);
drop function if exists public.house_pet_tag(text, integer, integer);
drop function if exists public.house_charge(uuid, integer, text);
drop function if exists public.house_upgrade_cost(text, integer);
drop function if exists public.house_rent_of(text);
drop table if exists public.house_greet_reports;
drop table if exists public.house_evictions;
drop table if exists public.house_leases;
commit;
