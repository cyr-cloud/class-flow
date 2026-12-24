import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

// 촬영 세트장(GAME-232 · 283): 고를 수 있는 세트마다 배경과 앞 소품 그림이 있어야 한다
const code = readFileSync(new URL('../components/space/PhotoSet.tsx', import.meta.url), 'utf8');
const ids = [...code.matchAll(/\["([a-z]+)", "[^"]+"\]/g)].map((m) => m[1]);

test('세트마다 배경과 앞 소품 그림이 있다', () => {
  assert.equal(ids.length, 11);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) for (const f of [id, `${id}-front`]) assert.ok(existsSync(new URL(`../public/media/photoset/${f}.webp`, import.meta.url)), `${f}.webp`);
});
