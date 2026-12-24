-- PRAC-45 (2026-12-24 사용자 「배움오솔길 문제 단답형이면 2발자국 주는게 나을듯?」)
-- 직접 쓰는 단답형만 2개. 순서 · 짝맞추기도 정답 키가 fill이라 단답형을 write로 따로 적는다. 채점은 fill과 같다.
-- 이미 받은 발자국은 건드리지 않는다(소급 없음). 정답 키를 다시 넣을 때는 scripts/sync-practice-keys.mjs가 write로 적는다.
begin;
alter table public.practice_bank_keys drop constraint practice_bank_keys_kind_check;
alter table public.practice_bank_keys add constraint practice_bank_keys_kind_check check (kind in ('pick', 'fill', 'write', 'blanks', 'output'));
do $do$
declare d text := pg_get_functiondef('public.practice_bank_submit(text, integer, jsonb)'::regprocedure); a text[] := array[
  $q$k.kind in ('fill', 'blanks')$q$, $q$k.kind in ('fill', 'write', 'blanks')$q$,
  $q$elsif k.kind = 'fill' then$q$, $q$elsif k.kind in ('fill', 'write') then$q$,
  $q$case when k.kind in ('pick', 'fill') then 1 else$q$, $q$case when k.kind = 'write' then 2 when k.kind in ('pick', 'fill') then 1 else$q$]; i integer;
begin
  for i in 1 .. 3 loop
    if (length(d) - length(replace(d, a[i * 2 - 1], ''))) <> length(a[i * 2 - 1]) then raise exception '바꿀 곳을 못 찾음 %', i; end if;
    d := replace(d, a[i * 2 - 1], a[i * 2]);
  end loop;
  execute d;
end $do$;
update public.practice_bank_keys set kind = 'write' where stage = 1 and kind = 'fill' and problem_id = any(array['LB-c8c876a2b2','LB-77b22a8de1','LB-739e11ac4a','LB-0f582cb4f3','LB-54423aead1','LB-96097b4c3c','LB-6d0fc994fe','LB-30868f515d','LB-51299728d1','LB-db86a237af','LB-687615f238','LB-ea61212c40','LB-191c1e8043','LB-094378a82d','LB-27a208984f','LB-50f818d06c','LB-3a17147e43','LB-e37c1fa687','LB-2f2e941b83','LB-fa6509ba74','LB-b551cf9183','LB-de70fbe431','LB-cec909c01a','LB-20d9c6d12c','LB-0c06b9366c','LB-0aa2c07222','LB-c17a65f581','LB-47ce4f574f','LB-1c58f1d2cf','LB-c6d2eb6524','LB-2d4bb2f490','LB-f8ebd7e002','LB-787011748c','LB-5fdbe05288','LB-9bb8e23ac4','LB-4eca014c7a','LB-5779c65aa9','LB-af4bb701b4','LB-8e0da33b43','LB-6516585029','LB-bd8efb461c','LB-62991db907','LB-7f042f9b6f','LB-5b6ada3826','LB-c17fede0bb','LB-0ea2053f5a','LB-09be8a9940','LB-72582aeace','LB-c3b340c252','LB-335e46d7de','LB-2addcd9f4e','LB-3a02d48a71','LB-c0f7e66022','LB-5cce740bf1','LB-30c0cee99d','LB-ab3eea7d0e','LB-021f18ef20','LB-079f3cef4a','LB-398ceb64d9','LB-e74e0817b8','LB-f716ee79ee','LB-5751be9edb','LB-1191462270','LB-5e17d48d95','LB-13884d27b2','LB-1b3747102e','LB-0c381f3e7e','LB-2379c4f742','LB-a2e29d4016','LB-b4c1eded70','LB-b0172d0b8b','LB-acffdd13b8','LB-2712fed791','LB-9b6e4ed8a8','LB-09d8b110d8','LB-e0f73208fa','LB-dfdb8517eb','LB-f1f8cbe8e6','LB-cd30207dc0','LB-2f29fd6adc','LB-95732b656e','LB-ef4c0ca89a','LB-32f0083ce7','LB-6b814712b4','LB-72374ef2ca','LB-5e13892dee','LB-3a918c9697','LB-0e401bfaf9','LB-3f810b8d64','LB-7f1ddff016']);
commit;
