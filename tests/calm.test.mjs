import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AWAY_MARGIN, isAway, isHeavyGlow, paceOf, put } from '../lib/space/calm.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const glow = (keys, iterations = Infinity) => ({ effect: { getComputedTiming: () => ({ iterations }), getKeyframes: () => keys } });

test('GAME-349: 화면에서 멀리 벗어난 것만 숨긴다', () => {
  const cam = { x: -1000, y: -500, z: 1 }, view = { width: 1000, height: 600 };
  assert.equal(isAway({ x: 1500, y: 800 }, cam, view), false);
  assert.equal(isAway({ x: 1000 - AWAY_MARGIN, y: 800 }, cam, view), false); // 화면 바로 밖은 미리 켜 둔다
  assert.equal(isAway({ x: 100, y: 800 }, cam, view), true);
  assert.equal(isAway({ x: 1500, y: 2500 }, cam, view), true);
  // 작게 줄이면 더 넓게 보인다
  assert.equal(isAway({ x: 2600, y: 800 }, { x: 0, y: 0, z: 0.5 }, view), false);
});

test('GAME-349: 끝없이 도는 그림자와 무지개만 띄엄띄엄 바꾼다', () => {
  assert.equal(isHeavyGlow(glow([{ filter: 'none' }, { filter: 'brightness(2)' }])), true);
  assert.equal(isHeavyGlow(glow([{ backgroundPositionX: '0' }])), true);
  assert.equal(isHeavyGlow(glow([{ transform: 'none' }, { opacity: '1' }])), false);
  const bar = glow([{ transform: 'none' }]); bar.effect.target = { ownerSVGElement: {} };
  assert.equal(isHeavyGlow(bar), true); // 미니맵 음악 막대
  const bulb = glow([{ opacity: '1' }]); bulb.effect.target = { closest: (q) => q === '[data-step]' };
  assert.equal(isHeavyGlow(bulb), true); // 전구
  assert.equal(isHeavyGlow(glow([{ backgroundPositionX: '0', easing: 'steps(1)' }])), false); // 양 걸음
  assert.equal(isHeavyGlow(glow([{ filter: 'none' }], 1)), false); // 한 번 나오는 스킬 효과는 그대로
});

test('GAME-349: 같은 값은 다시 쓰지 않고, 멀면 쉰다', () => {
  let writes = 0; const el = { dataset: new Proxy({}, { set: (o, k, v) => { writes++; o[k] = v; return true; } }) };
  put(el, 'go', 'true'); put(el, 'go', 'true'); put(el, 'go', 'false');
  assert.equal(writes, 2);
  const at = (away) => ({ hasAttribute: () => away });
  assert.ok(paceOf([at(true), null]) > paceOf([at(true), at(false)]));
});

test('GAME-349: 지도 장식은 화면 밖에서 숨고, 새 장식에도 표시가 있다', () => {
  const room = read('components/space/SpaceRoom.tsx'), css = read('components/space/SpaceRoom.module.css');
  for (const k of ['prop', 'lights', 'npc']) assert.match(room, new RegExp(`className=\\{styles\\.${k}\\} data-far=""`));
  assert.match(css, /\.world \[data-away\] \{ visibility: hidden !important; \}/);
  // 브라우저가 1.50을 1.5로 적으므로 숫자로 바꿔 비교해야 멈춘 것을 안다
  assert.match(room, /const px = \+p\.x\.toFixed\(2\)/);
});
