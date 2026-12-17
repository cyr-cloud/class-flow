import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {HOUSES, HOUSE_RENT, YARD, houseAt, houseLook} from '../lib/space/houses.ts';
import {MEDIEVAL} from '../lib/space/medieval.ts';
import {FANTASY} from '../lib/space/fantasy.ts';

const maps = {medieval: MEDIEVAL, fantasy: FANTASY};
const file = (src) => new URL(`../public${src}`, import.meta.url);

test('분양 집은 다섯 채이고 지도의 오두막 · 풍차 자리와 같다 (GAME-211)', () => {
  assert.equal(HOUSES.length, 5);
  assert.deepEqual(HOUSE_RENT, {medieval: 1500, fantasy: 2000});
  for (const h of HOUSES) {
    assert.ok(maps[h.zone].props.some((p) => p.kind === h.kind && p.x === h.x && p.y === h.y), h.id);
    assert.equal(houseAt(h.zone, h.kind, h.x, h.y), h);
  }
  // 지도에 남은 오두막 · 풍차는 모두 분양 집이다
  for (const [zone, map] of Object.entries(maps)) for (const p of map.props) if (['cottage', 'windmill', 'fcottage'].includes(p.kind)) assert.ok(houseAt(zone, p.kind, p.x, p.y), `${zone} ${p.kind} ${p.x},${p.y}`);
});

test('빈 집은 1등급 그림과 팻말, 입주한 집은 등급 그림 · 3등급부터 마당', () => {
  for (const h of HOUSES) {
    const empty = houseLook(h, null);
    assert.equal(empty.grade, 1); assert.ok(empty.sign); assert.equal(empty.yard, null); assert.deepEqual(empty.pets, []);
    assert.ok(existsSync(file(empty.sign.src)), empty.sign.src);
    let last = 0;
    for (const grade of [1, 2, 3, 4, 5]) {
      const look = houseLook(h, {grade, owner: '유코', yard: [{src: '/a.webp', w: 360}, {src: '/b.webp', w: 420}]});
      assert.ok(existsSync(file(look.house.src)), look.house.src);
      assert.equal(look.sign, null);
      assert.equal(!!look.yard, grade >= YARD.from, `${h.id} ${grade} 마당`);
      assert.equal(look.pets.length, grade >= YARD.from ? 2 : 0);
      if (look.yard) assert.ok(existsSync(file(look.yard.src)), look.yard.src);
      // 집 그림은 자리 가운데 · 바닥선에 서고, 등급이 오를수록 넓어진다
      assert.equal(look.house.left + look.house.w / 2, h.x); assert.equal(look.house.top + look.house.h, h.y);
      assert.ok(look.house.w > last, `${h.id} ${grade} 폭`); last = look.house.w;
    }
    const pets = houseLook(h, {grade: 5, owner: '유코', yard: [null, {src: '/b.webp', w: 420}]}).pets;
    assert.equal(pets.length, 1); assert.ok(pets[0].left > h.x, '오른쪽 칸');
  }
});

test('집 문 앞과 마당은 걸어 다닐 수 있다', () => {
  for (const h of HOUSES) for (const dx of [-200, 0, 200]) assert.ok(maps[h.zone].walkable({x: h.x + dx, y: h.y + 60}), `${h.id} ${dx}`);
});
