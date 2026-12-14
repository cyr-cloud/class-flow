-- 오답 노트(PRAC-17) 되돌리기. 오답 기록이 모두 지워진다(발자국·진도는 그대로).
drop function if exists public.practice_mistake_list();
drop function if exists public.practice_mistake_note(text, integer, text);
drop table if exists public.practice_mistakes;
