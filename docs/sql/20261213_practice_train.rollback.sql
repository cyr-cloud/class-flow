begin;
drop function if exists public.practice_train_list();
drop function if exists public.practice_train_submit(text, integer, jsonb);
drop function if exists public.practice_train_reveal(text, integer);
commit;
