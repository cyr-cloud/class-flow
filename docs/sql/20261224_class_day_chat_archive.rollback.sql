-- CLS-106 되돌리기. 채팅 글(마을 서버 DB)은 건드리지 않는다
begin;
drop function if exists public.day_chat_access(uuid);
alter table public.class_days drop column if exists chat_public;
commit;
