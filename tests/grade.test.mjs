import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('GAME-94: 마을 모습에 희귀·전설 등급이 실리고 이름표·카드·전설 반짝임에 쓰인다', () => {
  const store = read('lib/space/store.ts'), room = read('components/space/SpaceRoom.tsx'), css = read('components/space/SpaceRoom.module.css');
  assert.match(store, /grade\?: '희귀' \| '전설'/);
  assert.match(room, /className=\{styles\.name\} data-grade=/);
  assert.match(room, /grade === "전설" && <span className=\{styles\.sparkle\}/);
  // 사람 목록의 카드도 캐릭터를 눌렀을 때와 같은 등급 카드(2026-12-31 사용자 「여기서 클릭했을때도 전설, 희귀 캐릭터 다르게」)
  assert.match(room, /styles\.personCard\} data-grade=/);
  assert.match(css, /:is\(\.menu\.menuCard, \.personCard\)\[data-grade\]/);
  // 2026-12-07 사용자 「희귀, 전설, 유니크캐릭터 테두리를 좀더 두껍게」: 2px → 3.5px
  assert.match(css, /\.tag \.name\[data-grade="희귀"\] \{ border: 3px solid/);
  assert.match(css, /\.tag \.name\[data-grade="전설"\] \{ border: 3px solid/);
  // 사용자 「✨는 빼고 테두리만」
  assert.doesNotMatch(room, /data-grade=\{[^}]*\}>✨/);
});

test('유니크 캐릭터는 마을 이름표·카드 배지도 무지개(2026-12-06 사용자 「여기서도 무지개로」)', () => {
  const store = read('lib/space/store.ts'), css = read('components/space/SpaceRoom.module.css');
  assert.match(store, /grade\?: '희귀' \| '전설' \| '유니크'/);
  assert.match(store, /g === '유니크' \|\| g === '마스터' \? g : undefined/);
  assert.match(css, /\.tag \.name\[data-grade="유니크"\] \{[^}]*border-box/);
  assert.match(css, /\.tag\[data-me="true"\] \.name\[data-grade="유니크"\] \{ --tag-bg: var\(--color-ink\); \}/);
  assert.match(css, /\.gradeBadge\[data-grade="유니크"\]/);
});

test('GAME-94: 새 전설 캐릭터일 때만 축하 표를 주고, 운영의 관리자 시험 열기는 알리지 않는다', () => {
  const route = read('app/api/space/[action]/route.ts'), server = read('chat-server/space.mjs');
  assert.match(route, /r\.result === 'egg' && !r\.duplicate && r\.character\?\.grade === '전설' && \(me\.access !== 'admin' \|\| process\.env\.NODE_ENV !== 'production'\)/);
  assert.match(server, /socket\.on\('lucky'/);
  assert.match(server, /luckyUsed\.has\(l\.n\)/);
});

test('희귀·전설·유니크는 걸을 때 캐릭터 뒤로 반짝이가 따라온다(2026-12-07)', () => {
  const room = read('components/space/SpaceRoom.tsx'), css = read('components/space/SpaceRoom.module.css');
  assert.match(room, /grade && <span className=\{styles\.trail\}/);
  assert.match(css, /\.person\[data-go="true"\] \.trail \{ display: block; \}/);
  assert.match(css, /\.person\[data-left="true"\] \.trail \{ --dx: 96px; \}/);
  assert.match(css, /\.trail \{ display: none !important; \}/);
});

test('유니크는 무지개 별, 마스터는 큰 하트(2026-12-07)', () => {
  const store = read('lib/space/store.ts'), css = read('components/space/SpaceRoom.module.css');
  assert.match(store, /g === '마스터' \? g : undefined/);
  assert.match(css, /\.person\[data-grade="유니크"\] \.trail i \{ width: 18px; height: 18px; background: linear-gradient\(135deg, #fff, hsl\(/);
  assert.match(css, /\.person\[data-grade="마스터"\] \.trail i \{ width: 34px; height: 34px;/);
  assert.match(css, /\.person\[data-grade="마스터"\] \.trail i \{ clip-path: polygon\(50% 100%/);
});

test('GAME-348: 소개 카드의 X는 등급 그림판보다 위에 있다', () => {
  const css = read('components/space/SpaceRoom.module.css');
  const z = +css.match(/:is\(\.menuCard, \.personCard\) \.cardClose \{ z-index: (\d+);/)[1];
  // 카드 그림판 안에 있는 것(그림, 반짝임, 등급표)의 겹침 순서보다 커야 한다
  const inside = [...css.matchAll(/^[^\n]*(?:\.cardBody|\.cardGlints|\.cardGrade)[^{\n]*\{[^}\n]*z-index: (\d+)/gm)].map((m) => +m[1]);
  assert.ok(inside.length >= 2 && inside.every((n) => n < z), `${z} > ${inside}`);
});
