-- GAME-212 2단계 되돌리기. 가진 가구 · 놓은 가구 기록이 모두 사라진다(낸 발자국 내역은 footprints에 남는다)
begin;
drop function if exists public.furniture_act(text, text, text, integer, integer, bigint, text);
drop function if exists public.furniture_state();
drop function if exists public.furniture_room(text);
alter table public.house_leases drop column if exists room_floor;
alter table public.house_leases drop column if exists room_wall;
drop table if exists public.house_furniture;
drop table if exists public.user_furniture;
drop table if exists public.furniture_items;
commit;
