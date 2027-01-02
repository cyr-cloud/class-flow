import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flowers, GOLMOK_TOYS, nearToy } from '../lib/space/golmokToys.ts';
import { GOLMOK, golmokShopAt, nearRank } from '../lib/space/golmok.ts';
import { nearHall, shopRows } from '../lib/space/golmokHall.ts';
import { actScene, newState, sceneView } from '../lib/space/caseEngine.ts';

test('시계탑, 뽑기, 벽화 앞에 설 수 있고 다른 가게와 겹치지 않는다', () => {
  for (const [k, t] of Object.entries(GOLMOK_TOYS)) {
    const spots = []; for (let x = t.x - 200; x <= t.x + 200; x += 20) for (let y = t.y - 120; y <= t.y + 120; y += 20) if (GOLMOK.walkable({ x, y }) && nearToy({ x, y }) === k) spots.push({ x, y });
    assert.ok(spots.length > 20, `${k} 앞에 설 자리`);
    assert.ok(spots.some((p) => !golmokShopAt(p) && !nearRank(p) && !nearHall(p)), `${k} 혼자 열리는 자리`);
  }
});
test('현황판: 뽑기 줄은 DB가 수를 줄 때만 보인다', () => {
  const shops = { bakery: 1, cafe: 0, flower: 0, book: 0, food: 0, garage: 0, detective: 0, puzzle: 0, cats: 0 };
  assert.ok(!shopRows(shops).some((r) => r.id === 'blank')); assert.equal(shopRows({ ...shops, blank: 3 })[0].label, '🔮 SQL 빈칸 뽑기');
});
test('벽화: 많이 푼 날일수록 꽃이 크고, 안 푼 날은 새싹', () => {
  assert.deepEqual(flowers([{ day: 'a', n: 0 }, { day: 'b', n: 1 }, { day: 'c', n: 20 }, { day: 'd', n: 10 }]).map((d) => d.tall), [0, 18, 100, 50]);
});
test('사건 엔진: 어제 사진과 가루 붓은 조건이 맞을 때만, 카메라는 맞는 장면만 증거가 된다', () => {
  const map = { stations: [{ id: 's', things: [{ id: 'rug', name: '깔개' }] }] }, Ev = (id) => ({ id, icon: '', name: id, desc: '' });
  const doc = { stars: 2, evidence: { diff: Ev('diff'), cam: Ev('cam') }, faces: {}, start: [], taken: 'in', solved: 'fin', spots: [], scenes: {
    room: { kind: 'room', bg: '', map, before: 'b', brush: ['e:diff'], leave: { need: ['diff'], text: '' }, plain: '{name} 없음', looks: { rug: { compare: [{ text: '달라짐', give: ['diff'] }], brush: [{ text: '자국' }] } } },
    tape: { kind: 'tape', bg: '', title: '', help: '', from: 0, to: 9, next: 'room', frames: [{ at: 1, img: '', no: '아니에요' }, { at: 5, img: '', give: 'cam' }] } } };
  const s = newState(doc), look = (tool) => actScene('room', doc, s, { do: 'look', thing: 'rug', tool });
  assert.equal(look('brush'), null); assert.equal(sceneView('room', doc, s).brush, false);
  assert.equal(look('compare').brush, true); assert.equal(look('brush').look.text, '자국');
  assert.equal(actScene('tape', doc, s, { do: 'keep', frame: 0 }).text, '아니에요'); assert.equal(s.miss, 1);
  const r = actScene('tape', doc, s, { do: 'keep', frame: 1 }); assert.deepEqual([r.end, r.next, r.got], [true, 'room', ['cam']]);
  assert.ok(!JSON.stringify(sceneView('tape', doc, s)).includes('아니에요'));
});
