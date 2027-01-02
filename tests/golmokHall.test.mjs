import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const h = await import('../lib/space/golmokHall.ts'), g = await import('../lib/space/golmok.ts'), d = await import('../lib/space/decoList.ts');
const base = { day: '2027-01-02', right: 5, per: 2, lamps: 9, lit: 2, mine: 1, bonus: 5, got: false, shops: { bakery: 3, cafe: 2, flower: 0, book: 0, food: 0, garage: 0, detective: 0, puzzle: 0, cats: 0 }, week: [{ day: 'a', n: 2 }, { day: 'b', n: 4 }, { day: 'c', n: 5 }] };

test('가로등은 아홉 개이고 시장실 문 앞은 가게와 겹치지 않는다', () => {
  assert.equal(h.LAMPS.length, 9);
  assert.ok(h.nearHall(h.HALL_AT));
  for (const s of Object.values(g.GOLMOK_SHOPS)) assert.equal(h.nearHall(s), false);
  assert.equal(g.golmokShopAt(h.HALL_AT), null);
});
test('다음 가로등까지 남은 문제', () => {
  assert.equal(h.toNext(base), 1);
  assert.equal(h.toNext({ ...base, right: 6, lit: 3 }), 2);
  assert.equal(h.toNext({ ...base, right: 40, lit: 9 }), 0);
});
test('현황판 읽기는 숫자에서 나오는 말만 한다', () => {
  assert.deepEqual(h.readBoard(base), [`오늘 가장 많이 푼 곳은 ${g.GOLMOK_SHOPS.bakery.label}, 3문제예요.`, '지난 2일 평균은 하루 3문제예요. 오늘은 평균보다 2문제 많아요.']);
  assert.deepEqual(h.readBoard({ ...base, right: 0, shops: {}, week: [{ day: 'a', n: 0 }, { day: 'b', n: 0 }] }), []);
});
test('단골 물건은 가게마다 하나, 그림이 있고 DB와 같다', () => {
  const ids = Object.values(h.STAMP_GIFTS);
  assert.equal(new Set(ids).size, h.SHOP_IDS.length);
  for (const id of ids) { assert.ok(d.decoItem(id) && d.isStampDeco(id)); assert.ok(existsSync(`public/space/deco/${id}.webp`)); }
  const sql = new URL('../../yuco-store/server/supabase/migrations/202701021000_golmok_lights.sql', import.meta.url);
  if (existsSync(sql)) { const s = readFileSync(sql, 'utf8'); for (const [k, v] of Object.entries(h.STAMP_GIFTS)) assert.match(s, new RegExp(`'${k}' then '${v}'`)); }
});
test('도장판: 첫 판 모자, 둘째 판 꼬리와 발자국, 그 뒤로 발자국', () => {
  const b = (n, board, got = board > 0) => h.boardOf('bakery', { n, today: false, got, board }, 5);
  assert.deepEqual(b(4, 0), { no: 1, filled: 4, ready: false, item: 'gm-baker', steps: false });
  assert.deepEqual(b(7, 1), { no: 2, filled: 2, ready: false, item: 'gm-tail-cat', steps: true });
  assert.deepEqual(b(22, 1), { no: 2, filled: 5, ready: true, item: 'gm-tail-cat', steps: true });
  assert.deepEqual(b(22, 4), { no: 5, filled: 2, ready: false, item: null, steps: true });
  assert.equal(h.boardOf('bakery', { n: 6, today: false, got: true }, 5).no, 2, '예전 DB');
  // 선물은 DB가 정한다: 나중에 더한 선물도 판 번호와 상관없이 보인다(GAME-361b)
  const db = (n, board, item) => h.boardOf('bakery', { n, today: false, got: board > 0, board, item }, 5).item;
  assert.equal(db(26, 5, 'gm-new'), 'gm-new'); assert.equal(db(6, 1, null), null);
  for (const id of Object.values(h.STAMP_TAILS)) { assert.equal(d.decoItem(id)?.group, 'tail'); assert.ok(existsSync(`public/space/deco/${id}.webp`)); assert.equal(d.decoBackImage(id), d.decoImage(id)); }
});
