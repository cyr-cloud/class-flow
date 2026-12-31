import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOUSE_RENT, dwellers, houseHint, HOUSES, isMateDo, parseBoard } from '../lib/space/houses.ts';
import { personal } from '../lib/notices/model.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
test('룸메이트가 있으면 두 이름이 보이고, 룸메이트에게도 내 집이다', () => {
  const b = parseBoard({ now: 'x', houses: [{ id: 'm1', grade: 2, paidUntil: 'x', owner: '유코', mate: '보리', mateMe: true }], asks: [{ house: 'm2', owner: '초코' }, { house: '없는집' }] });
  assert.equal(dwellers(b.houses[0]), '유코, 보리');
  assert.equal(houseHint(HOUSES[0], b), '🏠 내 집 들어가기');
  assert.deepEqual(b.asks, [{ house: 'm2', owner: '초코' }]);
  assert.deepEqual(parseBoard({ now: 'x', houses: [] }).asks, [], '배포 전 DB에서도 열린다');
});
test('월세는 어느 존이든 똑같이 반으로 나뉜다', () => { for (const r of Object.values(HOUSE_RENT)) assert.equal(r % 2, 0); });
test('룸메이트 요청과 알림은 정해진 것만', () => {
  assert.ok(isMateDo('ask')); assert.ok(!isMateDo('kick'));
  for (const k of ['wish', 'ask', 'yes', 'no', 'left', 'soon', 'out', 'short', 'alone', 'own', 'lost', 'gone']) assert.ok(personal(`mate-${k}-12`)?.title, k);
  assert.equal(personal('mate-hack-1'), null);
});
test('「나만」으로 바꿔도 룸메이트는 쫓겨나지 않는다', () => assert.match(read('app/api/space/[action]/route.ts'), /mateId && entry\.mode === 'me' \? 'invited'/));
test('룸메 구하는 글: 이상한 집 번호는 집을 구하는 글로 본다', async () => {
  const { readMateBoard, mateRent, HOUSES } = await import('../lib/space/houses.ts');
  const b = readMateBoard({ home: 'zz', posts: [{ id: 'u', body: '구해요', house: 'm1' }, { id: 'v', body: '집', house: 'zz' }, null], wishes: [{ id: 'w', house: 'm1' }, { id: 'x' }] });
  assert.deepEqual([b.home, b.posts.map((p) => p.house), b.wishes.length], [null, ['m1', null], 1]);
  assert.equal(mateRent(HOUSES.find((h) => h.id === 'm1')), 750);
  assert.equal(readMateBoard({}), null);
});
