import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { percentOf, zoneSummary } from '../lib/admin/zones.ts';

const ch = (id, col) => ({ id, col, g: '기본', name: String(id), age: '', job: '', mbti: '', say: '', story: '', how: '', odds: '', price: '' });
const roster = [ch(1, '오피스'), ch(2, '오피스'), ch(17, '중세 왕국'), ch(18, '중세 왕국'), ch(33, '판타지 모험대')];

test('존 현황(GAME-92): 오피스는 모두에게, 중세 왕국은 중세 캐릭터를 하나라도 가진 회원만', () => {
  const s = zoneSummary({ members: 4, owned: [[1], [1, 2, 17], [17, 18, 33]] }, roster);
  assert.equal(s.members, 4);
  assert.equal(s.withCharacter, 3);
  const col = Object.fromEntries(s.collections.map((c) => [c.name, c]));
  assert.deepEqual([col['오피스'].opened, col['오피스'].completed, col['오피스'].size], [4, 1, 2]);
  assert.deepEqual([col['중세 왕국'].opened, col['중세 왕국'].completed], [2, 1]);
  assert.deepEqual([col['판타지 모험대'].opened, col['판타지 모험대'].space], [1, 'fantasy']); // 2026-12-14 학생 공개
  assert.deepEqual(s.zones, [{ space: 'office', name: '오피스', entered: 4 }, { space: 'medieval', name: '중세 왕국', entered: 2 }, { space: 'fantasy', name: '판타지 모험대', entered: 1 }]);
  // 가장 뒤 컬렉션 기준으로 한 번씩만 센다
  assert.deepEqual(s.furthest, [{ name: '오피스', count: 2 }, { name: '중세 왕국', count: 1 }, { name: '판타지 모험대', count: 1 }]);
});

test('존 현황: 빈 값이나 회원 수보다 많은 묶음도 깨지지 않는다', () => {
  assert.equal(zoneSummary(null, roster).members, 0);
  assert.equal(zoneSummary({ members: 0, owned: [[1]] }, roster).members, 1);
  assert.deepEqual([percentOf(1, 3), percentOf(5, 0)], [33, 0]);
});

test('누가 열었나(GAME-120): people가 오면 컬렉션마다 연 회원 닉네임과 다 모은 회원을 가나다순으로', () => {
  const s = zoneSummary({ members: 3, owned: [], people: [{ name: '하늘', ids: [1, 2, 17] }, { name: '가람', ids: [17] }, { name: null, ids: [] }] }, roster);
  const col = Object.fromEntries(s.collections.map((c) => [c.name, c]));
  assert.deepEqual(col['오피스'].who, ['(닉네임 없음)', '가람', '하늘']);
  assert.deepEqual(col['오피스'].done, ['하늘']);
  assert.deepEqual(col['중세 왕국'].who, ['가람', '하늘']);
  assert.deepEqual(col['판타지 모험대'].who, []);
  assert.equal(s.withCharacter, 2);
  // 예전 DB(people 없음)는 이름 없이 숫자만
  assert.deepEqual(zoneSummary({ members: 1, owned: [[1]] }, roster).collections[0].who, []);
});

test('존 현황 화면은 관리자만, 이메일·id 없이 보여 주고 관리자 첫 화면에 걸려 있다', () => {
  const page = readFileSync(new URL('../app/admin/zones/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /requireAdminPage\('\/admin\/zones'\)/);
  assert.match(page, /admin_zone_stats/);
  assert.doesNotMatch(page, /email|user_id/);
  assert.match(page, /누가 열었나/);
  assert.match(readFileSync(new URL('../app/admin/page.tsx', import.meta.url), 'utf8'), /'\/admin\/zones'/);
});
