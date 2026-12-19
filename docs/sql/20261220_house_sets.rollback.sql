-- 20261220_house_sets.sql 되돌리기: 세트 가구 · 바닥 · 벽지를 지우고(가진 사람 것도 지운다) 번호를 0~6으로 되돌린다.
-- 함수는 20261218_house_furniture_tabletop.sql의 furniture_act와 20261217_house_rent.sql의 my_house_titles를 다시 넣는다.
begin;
update public.house_leases set room_floor = 1 where room_floor > 6;
update public.house_leases set room_wall = 1 where room_wall > 6;
alter table public.house_leases drop constraint if exists house_leases_room_floor_check;
alter table public.house_leases drop constraint if exists house_leases_room_wall_check;
alter table public.house_leases add constraint house_leases_room_floor_check check (room_floor between 0 and 6);
alter table public.house_leases add constraint house_leases_room_wall_check check (room_wall between 0 and 6);
delete from public.house_furniture where item ~ '^s[wpcfmskj]-';
delete from public.user_furniture where item ~ '^s[wpcfmskj]-' or item ~ '^r[fw]([7-9]|1[0-4])$';
delete from public.furniture_items where item ~ '^s[wpcfmskj]-' or item ~ '^r[fw]([7-9]|1[0-4])$';
commit;
