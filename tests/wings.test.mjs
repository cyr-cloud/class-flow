import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 날개 학생 공개(2026-12-14 사용자 「학생에게까지 열어 이제」 「발자국 500」)
test('날개 다섯 종은 화면·마을 서버가 같은 이름을 쓰고 값은 발자국 500이다', async () => {
  const { WINGS, WING_PRICE, isWing } = await import('../lib/space/wingList.ts');
  assert.equal(WING_PRICE, 500);
  const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  const list = server.match(/const WINGS = new Set\(\[([^\]]+)\]\)/)?.[1].match(/'([a-z-]+)'/g).map((s) => s.slice(1, -1));
  assert.deepEqual(list, WINGS.map((w) => w.id));
  assert.ok(isWing('firefly') && !isWing('rocket') && !isWing(null));
});

test('날개는 관리자만이 아니다: 상점·날개 그림·날기에 관리자 조건이 없고, 입장권에 단 날개가 실린다', () => {
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  assert.ok(!room.includes('wingShopTest'), '관리자 시험용 날개 조건은 없앤다');
  assert.match(room, /isWing\(p\.wing\) && !p\.focus && !p\.sit/, '날개는 모든 사람에게 그린다');
  // 2026-12-14 운영에서 날개가 안 보였다: 화면에 넘기는 사람 정보(sync)가 wing을 빼먹었다
  assert.match(room, /const sync = \(\) => setPeople\(\[\.\.\.all\.values\(\)\]\.map\(\(\{[^}]*\bwing\b[^}]*\}\) => \(\{[^}]*\bwing\b/, 'sync가 wing을 넘긴다');
  const route = readFileSync(new URL('../app/api/space/[action]/route.ts', import.meta.url), 'utf8');
  assert.match(route, /action === 'wings'/);
  assert.match(route, /wearingWing\(\)/);
  const store = readFileSync(new URL('../lib/space/store.ts', import.meta.url), 'utf8');
  assert.match(store, /p\.wing \? \{ wing: p\.wing \}/);
});
