import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';

// CLS-106 day_chat_access를 실제 Postgres(PGlite, 마을 서버 개발 의존성)에서 돌린다. 운영 DB 함수(can_view_course 등)는 최소 모양으로 흉내 낸다
const pglite = new URL('../chat-server/node_modules/@electric-sql/pglite/dist/index.js', import.meta.url);
test('day_chat_access: staff always, students only on public visible days of their course, nobody else', {skip: !existsSync(pglite) && 'chat-server 의존성이 없어요(npm ci)'}, async () => {
  const {PGlite} = await import(pglite.href);
  const db = new PGlite();
  await db.exec(`
    create schema auth; create table auth.cur(uid uuid);
    create function auth.uid() returns uuid language sql as $$ select uid from auth.cur limit 1 $$;
    create role authenticated; create role service_role; create role anon;
    create table public.courses(id uuid primary key, owner_id uuid);
    create table public.course_operators(course_id uuid, user_id uuid);
    create function public.can_view_course(t uuid) returns boolean language sql as $$
      select exists(select 1 from public.courses c where c.id=t and c.owner_id=auth.uid()) or exists(select 1 from public.course_operators o where o.course_id=t and o.user_id=auth.uid()) $$;
    create table public.class_days(id uuid primary key, course_id uuid, live_code text, past_live_codes text[], visible boolean default true);
    create table public.class_joins(user_id uuid, code text);`);
  await db.exec(readFileSync(new URL('../docs/sql/20261224_class_day_chat_archive.sql', import.meta.url), 'utf8'));
  const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
  const [C, C2, D, D2, OTHER] = [id(100), id(200), id(10), id(11), id(12)];
  const [owner, op, stu, stranger, otherStu] = [id(1), id(2), id(3), id(4), id(5)];
  await db.exec(`insert into public.courses values('${C}','${owner}'),('${C2}','${stranger}'); insert into public.course_operators values('${C}','${op}');
    insert into public.class_days(id,course_id,live_code,past_live_codes) values('${D}','${C}','live3',array['old1','old2']),('${D2}','${C}',null,array['day2']),('${OTHER}','${C2}','x9',null);
    insert into public.class_joins values('${stu}','day2'),('${otherStu}','x9');`);
  const as = async (u, day = D) => {
    await db.exec(`delete from auth.cur; insert into auth.cur values(${u ? `'${u}'` : 'null'})`);
    return (await db.query(`select * from public.day_chat_access('${day}')`)).rows;
  };
  const codes = (rows) => rows.map((r) => r.code);
  assert.deepEqual(codes(await as(owner)), ['old1', 'old2', 'live3'], 'old sessions first, the live one last');
  assert.deepEqual((await as(owner)).map((r) => [r.live, r.staff]), [[false, true], [false, true], [true, true]]);
  assert.deepEqual(codes(await as(op)), ['old1', 'old2', 'live3'], 'course operators see it during and after class');
  assert.deepEqual(await as(stu), [], 'off by default');
  await db.exec(`update public.class_days set chat_public=true where id='${D}'`);
  assert.deepEqual((await as(stu)).map((r) => r.staff), [false, false, false], 'a student of this course on a public day');
  assert.deepEqual(await as(otherStu), [], 'a student of another course');
  assert.deepEqual(await as(stranger), [], 'a stranger (owner of another course)');
  assert.deepEqual(await as(null), [], 'not signed in');
  await db.exec(`update public.class_days set visible=false where id='${D}'`);
  assert.deepEqual(await as(stu), [], 'a hidden day stays closed');
  assert.deepEqual(codes(await as(owner)), ['old1', 'old2', 'live3']);
  await db.close();
});

// CLS-105c my_course_tags: 팀 채팅을 받을 운영진 판정(위 can_view_course와 같은 판정) · 수강 과정(class_joins 규칙)
test('my_course_tags: staff courses by owner/operator, student courses by joined live codes', {skip: !existsSync(pglite) && 'chat-server 의존성이 없어요(npm ci)'}, async () => {
  const {PGlite} = await import(pglite.href);
  const db = new PGlite();
  await db.exec(`
    create schema auth; create table auth.cur(uid uuid);
    create function auth.uid() returns uuid language sql as $$ select uid from auth.cur limit 1 $$;
    create role authenticated; create role service_role; create role anon;
    create table public.courses(id uuid primary key, owner_id uuid, created_at timestamptz default now());
    create table public.course_operators(course_id uuid, user_id uuid);
    create function public.can_view_course(t uuid) returns boolean language sql as $$
      select exists(select 1 from public.courses c where c.id=t and c.owner_id=auth.uid()) or exists(select 1 from public.course_operators o where o.course_id=t and o.user_id=auth.uid()) $$;
    create table public.class_days(id uuid primary key, course_id uuid, live_code text, past_live_codes text[]);
    create table public.class_joins(user_id uuid, code text, last_at timestamptz default now());`);
  await db.exec(readFileSync(new URL('../docs/sql/20261224_space_course_tags.sql', import.meta.url), 'utf8'));
  const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
  const [C, C2] = [id(100), id(200)];
  const [owner, op, stu, otherOp, otherStu, stranger] = [id(1), id(2), id(3), id(4), id(5), id(6)];
  await db.exec(`insert into public.courses(id,owner_id) values('${C}','${owner}'),('${C2}','${id(9)}');
    insert into public.course_operators values('${C}','${op}'),('${C2}','${otherOp}');
    insert into public.class_days values('${id(10)}','${C}','live3',array['old1']),('${id(11)}','${C2}','x9',null);
    insert into public.class_joins(user_id,code) values('${stu}','old1'),('${otherStu}','x9');`);
  const as = async (u) => {
    await db.exec(`delete from auth.cur; insert into auth.cur values(${u ? `'${u}'` : 'null'})`);
    return (await db.query(`select public.my_course_tags() as t`)).rows[0].t;
  };
  assert.deepEqual(await as(owner), {staff: [C], student: []});
  assert.deepEqual(await as(op), {staff: [C], student: []}, 'an operator of this course');
  assert.deepEqual(await as(otherOp), {staff: [C2], student: []}, 'an operator of another course gets only that course');
  assert.deepEqual(await as(stu), {staff: [], student: [C]}, 'joined through an old live code of the course');
  assert.deepEqual(await as(otherStu), {staff: [], student: [C2]});
  assert.deepEqual(await as(stranger), {staff: [], student: []});
  assert.deepEqual(await as(null), {staff: [], student: []});
  await db.close();
});
