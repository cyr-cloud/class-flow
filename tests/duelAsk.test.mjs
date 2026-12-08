import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');

test('대결(GAME-122): 집중 중인 사람에게는 대결 버튼을 잠그고 미리 알려 준다', () => {
  assert.match(room, /disabled=\{!!chosen\.focus\}/);
  assert.match(room, /대결 \(집중이 끝난 뒤에\)/);
});

test('대결(GAME-122): 같은 사람끼리 동시에 신청하면 번호가 작은 신청 하나만 띄운다', () => {
  assert.match(room, /mine\?\.to === n\.from && \(!mine\.id \|\| n\.id < mine\.id\)/);
  assert.match(room, /onAsked=/);
});
