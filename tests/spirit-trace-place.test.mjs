import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracePosition } from '../lib/space/spiritTraceToken.ts';
import { GOLMOK, GOLMOK_AREA, GOLMOK_DOOR, GOLMOK_EXIT } from '../lib/space/golmok.ts';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
test('표식은 모든 존에 심는다: 사이트, 마을 서버, 마을의 존 목록이 같다', () => {
  const site = [...read('../lib/space/spiritTraceToken.ts').match(/const MAPS = \{(.*?)\};/)[1].matchAll(/(\w+):/g)].map((m) => m[1]).sort();
  const server = [...read('../chat-server/spirit-trace.mjs').match(/const PLACES = new Set\(\[(.*?)\]\)/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
  // 문이 있는 존은 모두 chat-server/space.mjs에 { area, door, … } 한 줄로 있다
  const zones = ['village', ...[...read('../chat-server/space.mjs').matchAll(/^ {2}(\w+): \{ area: /gm)].map((m) => m[1])].filter((v, i, a) => a.indexOf(v) === i).sort();
  assert.ok(zones.includes('golmok') && zones.length >= 6, zones.join());
  assert.deepEqual(site, zones); assert.deepEqual(server, zones);
});
test('골목 마을: 걸을 수 있는 곳이면 심고, 드나드는 문 앞과 건물 자리는 안 된다', () => {
  const at = (p) => tracePosition({ place: 'golmok', x: p.x, y: p.y });
  let walk = 0, ok = 0;
  for (let x = GOLMOK_AREA.left; x < GOLMOK_AREA.right; x += 60) for (let y = GOLMOK_AREA.top; y < GOLMOK_AREA.bottom; y += 60) { const w = GOLMOK.walkable({ x, y }), p = at({ x, y }); if (w) walk++; if (p) ok++; if (!w) assert.equal(p, null); }
  assert.ok(ok / walk > 0.95, `걸을 수 있는 곳 ${walk} 중 ${ok}`);
  assert.equal(at(GOLMOK_EXIT), null); assert.equal(at(GOLMOK_DOOR), null);
  assert.equal(tracePosition({ place: 'nowhere', x: 1, y: 1 }), null);
});
