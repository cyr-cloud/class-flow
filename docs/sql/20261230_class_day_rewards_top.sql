-- CLS-139b 참여 보상을 랭킹 순위까지만 주기 (2026-12-30, 사용자 「1등만 주기 이런거 없나」)
-- top: 비어 있으면 참여한 학생 모두, 1이면 1등만, 3이면 3등까지(동점은 같이). 되돌리기: alter table public.class_day_rewards drop column top;
alter table public.class_day_rewards add column if not exists top integer check (top in (1, 3));
