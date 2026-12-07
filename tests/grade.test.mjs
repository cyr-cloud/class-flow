import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('GAME-94: 마을 모습에 희귀·전설 등급이 실리고 이름표·카드·전설 반짝임에 쓰인다', () => {
  const store = read('lib/space/store.ts'), room = read('components/space/SpaceRoom.tsx'), css = read('components/space/SpaceRoom.module.css');
  assert.match(store, /grade\?: '희귀' \| '전설'/);
  assert.match(room, /className=\{styles\.name\} data-grade=/);
  assert.match(room, /grade === "전설" && <span className=\{styles\.sparkle\}/);
  assert.match(room, /styles\.gradeBadge/);
  // 2026-12-07 사용자 「희귀, 전설, 유니크캐릭터 테두리를 좀더 두껍게」: 2px → 3.5px
  assert.match(css, /\.tag \.name\[data-grade="희귀"\] \{ border: 4px solid/);
  assert.match(css, /\.tag \.name\[data-grade="전설"\] \{ border: 4px solid/);
  // 사용자 「✨는 빼고 테두리만」
  assert.doesNotMatch(room, /data-grade=\{[^}]*\}>✨/);
});

test('유니크 캐릭터는 마을 이름표·카드 배지도 무지개(2026-12-06 사용자 「여기서도 무지개로」)', () => {
  const store = read('lib/space/store.ts'), css = read('components/space/SpaceRoom.module.css');
  assert.match(store, /grade\?: '희귀' \| '전설' \| '유니크'/);
  assert.match(store, /g === '유니크' \? g : undefined/);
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
