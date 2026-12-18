-- 집 출입(GAME-214) 되돌리기
begin;
drop function if exists public.house_entry_find(text);
drop function if exists public.house_entry_act(text, text, text, uuid);
drop function if exists public.house_entry(text);
drop table if exists public.house_invites;
alter table public.house_leases drop column if exists entry;
commit;
