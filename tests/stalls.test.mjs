import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('입점(GAME-309): 그림은 다시 검사하고, 신청 전에 동의를 받고, 관리자 화면은 관리자만 연다', () => {
  const api = read('app/api/space/stall/route.ts');
  assert.match(api, /origin !== new URL/); assert.match(api, /webpSize\(bytes\)/); assert.match(api, /text\('agree'\) !== 'yes'/);
  assert.match(read('app/admin/stalls/page.tsx'), /access !== 'admin'\) return null/); assert.match(read('app/admin/stalls/actions.ts'), /checkAdmin\(\{ readOnly: false \}\)\)\.access !== 'admin'/);
});
test('입점: 화면에 적힌 값과 날짜가 규칙과 같다', () => {
  const model = read('lib/space/stallModel.ts');
  assert.match(model, /costume: 50, ride: 250/); assert.match(model, /stallDay\(friday, 10\)/);
  assert.match(read('components/space/StallApplyDialog.tsx'), /옷은 발자국 50개, 탈것은 250개/);
  assert.match(read('components/space/SpaceRoom.tsx'), /\["gm-stall-red", "gm-stall-yellow", "gm-stall-purple"\]/);
});
test('입점: 실명이 학생 화면으로 가지 않는다', () => {
  for (const f of ['components/space/StallDialog.tsx', 'components/space/StallForm.tsx']) assert.doesNotMatch(read(f), /\bwho\b|display_name|email/);
});
